#!/usr/bin/env python3
"""Pre-commit SonarQube quality gate check.

Derives project key, version, and source dirs from pyproject.toml — no manual
sonar config needed. Runs the scanner via Docker, waits for the CE task to
complete (no sleep guesses), auto-assigns the default quality gate when the
project is new (status NONE), then checks the gate.
Skips gracefully if the server is not running.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import tomllib
from hashlib import sha1
from pathlib import Path


def load_env(repo_root: Path) -> None:
    env_file = repo_root / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip())


def is_js_project(repo_root: Path) -> bool:
    return (repo_root / "package.json").exists()


def read_project_meta(repo_root: Path) -> tuple[str, str]:
    if is_js_project(repo_root):
        pkg = json.loads((repo_root / "package.json").read_text())
        return pkg.get("name", "unknown"), pkg.get("version", "0.1.0")
    with open(repo_root / "pyproject.toml", "rb") as f:
        data = tomllib.load(f)
    project = data["project"]
    return project["name"], project.get("version", "0.1.0")


def has_sonar_properties(repo_root: Path) -> bool:
    return (repo_root / "sonar-project.properties").exists()


def _read_properties_sources(repo_root: Path) -> list[str]:
    """Parse sonar.sources from sonar-project.properties."""
    props = repo_root / "sonar-project.properties"
    for line in props.read_text().splitlines():
        stripped = line.strip()
        if stripped.startswith("sonar.sources="):
            value = stripped.removeprefix("sonar.sources=")
            return [s.strip() for s in value.split(",") if s.strip()]
    return ["src"]


def read_sonar_sources(repo_root: Path) -> list[str]:
    """Return the list of source directories for this project.

    Reads from sonar-project.properties if it exists, otherwise from
    [tool.sonar].sources in pyproject.toml.
    """
    if has_sonar_properties(repo_root):
        return _read_properties_sources(repo_root)
    try:
        with open(repo_root / "pyproject.toml", "rb") as f:
            data = tomllib.load(f)
        return data.get("tool", {}).get("sonar", {}).get("sources", ["src"])
    except FileNotFoundError:
        return ["src"]


def server_ready(host: str) -> bool:
    result = subprocess.run(
        ["curl", "-sf", f"{host}/api/system/status"],
        capture_output=True,
        text=True,
    )
    return '"status":"UP"' in result.stdout


def coverage_stale(repo_root: Path, source_dirs: list[str]) -> bool:
    if is_js_project(repo_root):
        lcov = repo_root / "coverage" / "lcov.info"
        if not lcov.exists():
            return True
        lcov_mtime = lcov.stat().st_mtime
    else:
        xml = repo_root / "coverage.xml"
        if not xml.exists():
            return True
        lcov_mtime = xml.stat().st_mtime
    for d in source_dirs:
        src = repo_root / d
        if src.exists() and lcov_mtime < src.stat().st_mtime:
            return True
    return False


def generate_coverage(repo_root: Path) -> None:
    if is_js_project(repo_root):
        subprocess.run(
            ["pnpm", "exec", "jest", "--coverage", "--passWithNoTests"],
            cwd=repo_root,
            check=True,
        )
    else:
        subprocess.run(
            ["uv", "run", "pytest", "--cov", "--cov-report=xml", "--quiet"],
            cwd=repo_root,
            check=True,
        )


def is_git_worktree(repo_root: Path) -> bool:
    """Return True if repo_root is a git worktree (not the main working tree)."""
    git_file = repo_root / ".git"
    return git_file.is_file()


def get_scanner_work_dir(repo_root: Path) -> Path:
    repo_hash = sha1(str(repo_root.resolve()).encode("utf-8")).hexdigest()[:12]
    return Path(tempfile.gettempdir()) / f"sonar-scanner-{repo_root.name}-{repo_hash}"


def run_scanner(
    repo_root: Path,
    scanner_work_dir: Path,
    token: str,
    host: str,
    project_key: str,
    project_version: str,
    sources: list[str],
) -> None:
    worktree = is_git_worktree(repo_root)
    shutil.rmtree(scanner_work_dir, ignore_errors=True)
    scanner_work_dir.mkdir(parents=True, exist_ok=True)
    cmd = [
        "docker", "run", "--rm",
        "--network", "host",
        "-e", f"SONAR_TOKEN={token}",
        "-e", f"SONAR_HOST_URL={host}",
        "-v", f"{repo_root}:/usr/src",
        "-v", f"{scanner_work_dir}:/tmp/sonar-scanner-work",
        "sonarsource/sonar-scanner-cli:5",
        "-Dsonar.projectBaseDir=/usr/src",
        "-Dsonar.working.directory=/tmp/sonar-scanner-work",
        f"-Dsonar.projectKey={project_key}",
        f"-Dsonar.projectName={project_key}",
        f"-Dsonar.projectVersion={project_version}",
    ]
    if hasattr(os, "getuid") and hasattr(os, "getgid"):
        cmd[2:2] = ["--user", f"{os.getuid()}:{os.getgid()}"]
    if not has_sonar_properties(repo_root):
        cmd.append(f"-Dsonar.sources={','.join(sources)}")
    if worktree:
        # JGit in SonarQube 10.x cannot resolve worktree gitdir references
        # inside the container. Disable SCM to skip blame; code analysis is
        # unaffected.
        cmd.append("-Dsonar.scm.disabled=true")
    subprocess.run(cmd, check=True)


def read_ce_task_id(scanner_work_dir: Path) -> str:
    task_file = scanner_work_dir / "report-task.txt"
    if not task_file.exists():
        return ""
    for line in task_file.read_text().splitlines():
        if line.startswith("ceTaskId="):
            return line.partition("=")[2].strip()
    return ""


def wait_for_analysis(host: str, token: str, task_id: str) -> bool:
    """Poll CE task until SUCCESS, FAILED, or CANCELLED. Returns True on SUCCESS."""
    while True:
        result = subprocess.run(
            [
                "curl", "-sf", "-u", f"{token}:",
                f"{host}/api/ce/task?id={task_id}",
            ],
            capture_output=True,
            text=True,
        )
        try:
            status = json.loads(result.stdout)["task"]["status"]
        except (json.JSONDecodeError, KeyError):
            return False
        if status == "SUCCESS":
            return True
        if status in ("FAILED", "CANCELLED"):
            return False
        time.sleep(2)


def quality_gate_status(host: str, token: str, project_key: str) -> str:
    result = subprocess.run(
        [
            "curl", "-sf", "-u", f"{token}:",
            f"{host}/api/qualitygates/project_status?projectKey={project_key}",
        ],
        capture_output=True,
        text=True,
    )
    try:
        return json.loads(result.stdout)["projectStatus"]["status"]
    except (json.JSONDecodeError, KeyError):
        return "ERROR"


def quality_gate_details(host: str, token: str, project_key: str) -> dict:
    result = subprocess.run(
        [
            "curl", "-sf", "-u", f"{token}:",
            f"{host}/api/qualitygates/project_status?projectKey={project_key}",
        ],
        capture_output=True,
        text=True,
    )
    try:
        return json.loads(result.stdout).get("projectStatus", {})
    except json.JSONDecodeError:
        return {}


def get_default_gate_id(host: str, token: str) -> str:
    result = subprocess.run(
        [
            "curl", "-sf", "-u", f"{token}:",
            f"{host}/api/qualitygates/list",
        ],
        capture_output=True,
        text=True,
    )
    try:
        gates = json.loads(result.stdout).get("qualitygates", [])
        for gate in gates:
            if gate.get("isDefault"):
                return str(gate["id"])
        return ""
    except (json.JSONDecodeError, KeyError):
        return ""


def get_issues(host: str, token: str, project_key: str) -> list[dict]:
    result = subprocess.run(
        [
            "curl", "-sf", "-u", f"{token}:",
            f"{host}/api/issues/search?componentKeys={project_key}&resolved=false&ps=50",
        ],
        capture_output=True,
        text=True,
    )
    try:
        return json.loads(result.stdout).get("issues", [])
    except (json.JSONDecodeError, KeyError):
        return []


def ensure_gate_assigned(host: str, token: str, project_key: str, status: str) -> str:
    """If status is NONE, assign the default gate and return the refreshed status."""
    if status != "NONE":
        return status
    gate_id = get_default_gate_id(host, token)
    if not gate_id:
        print("Warning: no default quality gate found — treating NONE as passing")
        return status
    print(f"Assigning default quality gate (id={gate_id})...")
    assign_quality_gate(host, token, project_key, gate_id)
    return quality_gate_status(host, token, project_key)


def assign_quality_gate(host: str, token: str, project_key: str, gate_id: str) -> None:
    subprocess.run(
        [
            "curl", "-sf", "-u", f"{token}:",
            "-X", "POST",
            f"{host}/api/qualitygates/select",
            "-d", f"projectKey={project_key}&gateId={gate_id}",
        ],
        capture_output=True,
        text=True,
    )


def main() -> None:
    repo_root = Path(
        subprocess.run(
            ["git", "rev-parse", "--show-toplevel"],
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()
    )

    load_env(repo_root)

    host = os.environ.get("SONAR_HOST_URL", "http://localhost:9000")
    token = os.environ.get("SONAR_TOKEN", "")

    if not server_ready(host):
        print("SonarQube not running — skipping sonar check")
        print("  Start with: make sonar-up")
        print("  Or bypass:  SKIP_SONAR=1 git commit")
        return

    if not token:
        print("ERROR: SONAR_TOKEN not set — run: make sonar-setup")
        print("  Or bypass: SKIP_SONAR=1 git commit")
        sys.exit(1)

    project_key, project_version = read_project_meta(repo_root)
    sources = read_sonar_sources(repo_root)
    scanner_work_dir = get_scanner_work_dir(repo_root)

    if coverage_stale(repo_root, sources):
        print("Generating coverage report...")
        generate_coverage(repo_root)

    print("Running sonar-scanner...")
    run_scanner(
        repo_root,
        scanner_work_dir,
        token,
        host,
        project_key,
        project_version,
        sources,
    )

    print("Waiting for analysis to complete...")
    task_id = read_ce_task_id(scanner_work_dir)
    if not task_id:
        print(f"ERROR: could not read CE task ID from {scanner_work_dir / 'report-task.txt'}")
        sys.exit(1)
    if not wait_for_analysis(host, token, task_id):
        print("ERROR: SonarQube analysis task failed or was cancelled")
        sys.exit(1)

    status = quality_gate_status(host, token, project_key)
    status = ensure_gate_assigned(host, token, project_key, status)

    if status in ("OK", "NONE"):
        print(f"Quality gate: PASSED ({status})")
    else:
        print("\nQuality gate: FAILED")
        details = quality_gate_details(host, token, project_key)
        failed_conditions = [
            condition
            for condition in details.get("conditions", [])
            if condition.get("status") == "ERROR"
        ]
        if failed_conditions:
            print("\n  Failed conditions:")
            for condition in failed_conditions:
                metric = condition.get("metricKey", "?")
                actual = condition.get("actualValue", "?")
                comparator = condition.get("comparator", "?")
                threshold = condition.get("errorThreshold", "?")
                print(f"  {metric}: {actual} {comparator} {threshold}")
        issues = get_issues(host, token, project_key)
        if issues:
            print(f"\n  {len(issues)} issue(s):")
            for issue in issues:
                component = issue.get("component", "").split(":")[-1]
                line = issue.get("line", "?")
                severity = issue.get("severity", "?")
                message = issue.get("message", "?")
                print(f"  [{severity}] {component}:{line} — {message}")
        print(f"\n  View details: {host}/dashboard?id={project_key}")
        print("  Or bypass:    SKIP_SONAR=1 git commit")
        sys.exit(1)


if __name__ == "__main__":
    main()
