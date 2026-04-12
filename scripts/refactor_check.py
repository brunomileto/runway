#!/usr/bin/env python3
"""Post-commit refactor detector.

Accumulates lines changed across commits. When the threshold is hit (or a refactor
is already pending), runs Claude to review the diff. Tracks state in the git dir.
"""

from __future__ import annotations

import os
import subprocess
import sys
import tomllib
from pathlib import Path


PARENT_COMMIT = "HEAD~1"
DEFAULT_CLI_PROVIDER = "claude"
DEFAULT_TIMEOUT_SECONDS = 120
CLI_PROVIDER_ENV_VAR = "REFACTOR_CHECK_CLI"
TIMEOUT_ENV_VAR = "REFACTOR_CHECK_TIMEOUT_SECONDS"


def read_threshold(repo_root: Path) -> int:
    with open(repo_root / "pyproject.toml", "rb") as f:
        data = tomllib.load(f)
    return int(data["tool"]["refactor-check"]["threshold"])


def read_state(state_file: Path) -> dict:
    defaults = {
        "accumulated_lines": 0,
        "last_checked_commit": "",
        "pending_refactor": False,
    }
    if not state_file.exists():
        return defaults

    state = dict(defaults)
    for line in state_file.read_text().splitlines():
        if "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip()
        if key == "accumulated_lines":
            state["accumulated_lines"] = int(value) if value.isdigit() else 0
        elif key == "last_checked_commit":
            state["last_checked_commit"] = value
        elif key == "pending_refactor":
            state["pending_refactor"] = value == "true"
    return state


def write_state(state_file: Path, state: dict) -> None:
    pending = "true" if state["pending_refactor"] else "false"
    state_file.write_text(
        f"accumulated_lines={state['accumulated_lines']}\n"
        f"last_checked_commit={state['last_checked_commit']}\n"
        f"pending_refactor={pending}\n"
    )


def current_commit(repo_root: Path) -> str:
    result = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=repo_root,
        capture_output=True,
        text=True,
    )
    return result.stdout.strip()


def git_dir(repo_root: Path) -> Path:
    result = subprocess.run(
        ["git", "rev-parse", "--git-dir"],
        cwd=repo_root,
        capture_output=True,
        text=True,
        check=True,
    )
    resolved = Path(result.stdout.strip())
    if not resolved.is_absolute():
        resolved = repo_root / resolved
    return resolved.resolve()


def count_diff_lines(repo_root: Path) -> int:
    # Check if HEAD~1 exists (not the first commit)
    check = subprocess.run(
        ["git", "rev-parse", PARENT_COMMIT],
        cwd=repo_root,
        capture_output=True,
    )
    if check.returncode != 0:
        return 0

    result = subprocess.run(
        ["git", "diff", PARENT_COMMIT, "HEAD", "--numstat"],
        cwd=repo_root,
        capture_output=True,
        text=True,
    )
    total = 0
    for line in result.stdout.splitlines():
        parts = line.split("\t")
        if len(parts) >= 2:
            try:
                total += int(parts[0]) + int(parts[1])
            except ValueError:
                pass
    return total


def get_diff(repo_root: Path) -> str:
    result = subprocess.run(
        ["git", "diff", PARENT_COMMIT, "HEAD"],
        cwd=repo_root,
        capture_output=True,
        text=True,
    )
    return result.stdout


def read_cli_provider() -> str:
    provider = os.environ.get(CLI_PROVIDER_ENV_VAR, DEFAULT_CLI_PROVIDER).strip().lower()
    return provider or DEFAULT_CLI_PROVIDER


def read_timeout_seconds() -> int:
    raw_timeout = os.environ.get(TIMEOUT_ENV_VAR)
    if raw_timeout is None:
        return DEFAULT_TIMEOUT_SECONDS

    try:
        timeout = int(raw_timeout)
    except ValueError:
        return DEFAULT_TIMEOUT_SECONDS

    return timeout if timeout > 0 else DEFAULT_TIMEOUT_SECONDS


def build_detector_command(provider: str) -> list[str] | None:
    if provider == "claude":
        return ["claude", "--agent", "refactor-detector", "-p", "-"]
    if provider == "codex":
        return ["codex", "exec", "--sandbox", "read-only", "-"]
    return None


def build_detector_prompt(provider: str, prompt: str) -> str:
    if provider == "codex":
        return f"/refactor-detector\n\n{prompt}"
    return prompt


def run_detector(prompt: str, repo_root: Path, provider: str) -> str | None:
    command = build_detector_command(provider)
    if command is None:
        return None

    try:
        result = subprocess.run(
            command,
            cwd=repo_root,
            input=build_detector_prompt(provider, prompt),
            capture_output=True,
            text=True,
            timeout=read_timeout_seconds(),
        )
        output = result.stdout.strip()
        if not output:
            return "OK"
        # Agent produces a full report; the verdict is always the last non-empty line
        last_line = next(
            (line.strip() for line in reversed(output.splitlines()) if line.strip()),
            "OK",
        )
        return last_line
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return None  # None signals the selected CLI was unavailable


def build_prompt(diff: str, pending_message: str | None) -> str:
    if pending_message:
        return (
            f"Previous concern flagged:\n\n"
            f"{pending_message}\n\n"
            f"New diff since then:\n\n"
            f"{diff}"
        )
    return diff


def main() -> None:
    repo_root = Path(
        subprocess.run(
            ["git", "rev-parse", "--show-toplevel"],
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()
    )
    repo_git_dir = git_dir(repo_root)

    state_file = repo_git_dir / "refactor-state"
    pending_msg_file = repo_git_dir / "refactor-pending-message"

    threshold = read_threshold(repo_root)
    state = read_state(state_file)
    lines = count_diff_lines(repo_root)
    new_accumulated = state["accumulated_lines"] + lines
    commit = current_commit(repo_root)

    # SKIP_REFACTOR_CHECK — accumulate but skip claude, never clears pending
    if os.environ.get("SKIP_REFACTOR_CHECK") == "1":
        state["accumulated_lines"] = new_accumulated
        state["last_checked_commit"] = commit
        write_state(state_file, state)
        print(f"SKIP_REFACTOR_CHECK=1 — skipping refactor check (counter: {new_accumulated}/{threshold})")
        return

    # Below threshold and nothing pending — just accumulate
    if not state["pending_refactor"] and new_accumulated < threshold:
        state["accumulated_lines"] = new_accumulated
        state["last_checked_commit"] = commit
        state["pending_refactor"] = False
        write_state(state_file, state)
        print(f"refactor-check: {new_accumulated}/{threshold} lines accumulated")
        return

    # Claude not available — accumulate and warn
    pending_message = pending_msg_file.read_text().strip() if (state["pending_refactor"] and pending_msg_file.exists()) else None
    diff = get_diff(repo_root)
    prompt = build_prompt(diff, pending_message)
    provider = read_cli_provider()
    response = run_detector(prompt, repo_root, provider)

    if response is None:
        state["accumulated_lines"] = new_accumulated
        state["last_checked_commit"] = commit
        write_state(state_file, state)
        print(
            f"⚠  refactor-check: {provider} unavailable, skipping "
            f"(counter: {new_accumulated}/{threshold})"
        )
        return

    if response.startswith("REFACTOR_NEEDED"):
        msg = response.removeprefix("REFACTOR_NEEDED:").strip()
        state["accumulated_lines"] = new_accumulated
        state["last_checked_commit"] = commit
        state["pending_refactor"] = True
        write_state(state_file, state)
        pending_msg_file.write_text(msg)
        print(f"\n⚠  Refactor recommended: {msg}")
        print("   Counter not reset. Address this before it will clear.")
    else:
        state["accumulated_lines"] = 0
        state["last_checked_commit"] = commit
        state["pending_refactor"] = False
        write_state(state_file, state)
        pending_msg_file.unlink(missing_ok=True)
        print(f"✓ refactor-check passed, counter reset (was {new_accumulated}/{threshold})")


if __name__ == "__main__":
    main()
