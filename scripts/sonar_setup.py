#!/usr/bin/env python3
"""One-time SonarQube token setup.

Token is stored globally at ~/.config/sonarqube/token and shared across all
projects on this machine. If the token already exists globally, it is written
to the local .env without calling the API again.

Uses admin:admin — this is local-only infrastructure, password stays at default.
Safe to re-run: skips if SONAR_TOKEN is already set in .env.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path


GLOBAL_TOKEN_FILE = Path.home() / ".config" / "sonarqube" / "token"
SONAR_TOKEN_KEY = "SONAR_TOKEN="


def server_ready(host: str) -> bool:
    result = subprocess.run(
        ["curl", "-sf", f"{host}/api/system/status"],
        capture_output=True,
        text=True,
    )
    return '"status":"UP"' in result.stdout


def token_already_set(env_file: Path) -> bool:
    if not env_file.exists():
        return False
    for line in env_file.read_text().splitlines():
        if line.startswith(SONAR_TOKEN_KEY) and len(line) > len(SONAR_TOKEN_KEY):
            return True
    return False


def read_global_token() -> str:
    if GLOBAL_TOKEN_FILE.exists():
        return GLOBAL_TOKEN_FILE.read_text().strip()
    return ""


def generate_token(host: str) -> str:
    result = subprocess.run(
        [
            "curl", "-sf", "-u", "admin:admin1",
            "-X", "POST",
            f"{host}/api/user_tokens/generate",
            "-d", "name=local-dev",
        ],
        capture_output=True,
        text=True,
    )
    try:
        return json.loads(result.stdout)["token"]
    except (json.JSONDecodeError, KeyError):
        return ""


def save_global_token(token: str) -> None:
    GLOBAL_TOKEN_FILE.parent.mkdir(parents=True, exist_ok=True)
    GLOBAL_TOKEN_FILE.write_text(token)


def write_token_to_env(env_file: Path, env_example: Path, token: str) -> None:
    if not env_file.exists():
        env_file.write_text(env_example.read_text())

    content = env_file.read_text()
    if SONAR_TOKEN_KEY in content:
        lines = [
            f"{SONAR_TOKEN_KEY}{token}" if line.startswith(SONAR_TOKEN_KEY) else line
            for line in content.splitlines()
        ]
        env_file.write_text("\n".join(lines) + "\n")
    else:
        with env_file.open("a") as f:
            f.write(f"\n{SONAR_TOKEN_KEY}{token}\n")


def main() -> None:
    repo_root = Path(
        subprocess.run(
            ["git", "rev-parse", "--show-toplevel"],
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()
    )

    host = os.environ.get("SONAR_HOST_URL", "http://localhost:9000")
    env_file = repo_root / ".env"

    if token_already_set(env_file):
        print("SONAR_TOKEN already set in .env — skipping")
        return

    if not server_ready(host):
        print("ERROR: SonarQube not running — start with: make sonar-up")
        sys.exit(1)

    token = read_global_token()

    if token:
        print(f"Using existing token from {GLOBAL_TOKEN_FILE}")
    else:
        print("Generating SonarQube token...")
        token = generate_token(host)

        if not token:
            print("ERROR: Could not generate token.")
            print("  If the admin password was changed, generate manually:")
            print(f"  {host}/account/security → save to {GLOBAL_TOKEN_FILE}")
            sys.exit(1)

        save_global_token(token)
        print(f"Token saved to {GLOBAL_TOKEN_FILE}")

    write_token_to_env(env_file, repo_root / ".env.example", token)
    print("Token written to .env — run 'make sonar' to verify")


if __name__ == "__main__":
    main()
