from __future__ import annotations

import importlib.util
from pathlib import Path


MODULE_PATH = Path(__file__).resolve().parents[1] / "scripts" / "refactor_check.py"
SPEC = importlib.util.spec_from_file_location("refactor_check", MODULE_PATH)
assert SPEC is not None
assert SPEC.loader is not None
refactor_check = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(refactor_check)


def test_read_cli_provider_defaults_to_claude(monkeypatch) -> None:
    monkeypatch.delenv(refactor_check.CLI_PROVIDER_ENV_VAR, raising=False)

    assert refactor_check.read_cli_provider() == "claude"


def test_read_cli_provider_normalizes_value(monkeypatch) -> None:
    monkeypatch.setenv(refactor_check.CLI_PROVIDER_ENV_VAR, "  CoDeX ")

    assert refactor_check.read_cli_provider() == "codex"


def test_read_timeout_seconds_defaults_to_120(monkeypatch) -> None:
    monkeypatch.delenv(refactor_check.TIMEOUT_ENV_VAR, raising=False)

    assert refactor_check.read_timeout_seconds() == 120


def test_read_timeout_seconds_falls_back_for_invalid_values(monkeypatch) -> None:
    monkeypatch.setenv(refactor_check.TIMEOUT_ENV_VAR, "invalid")
    assert refactor_check.read_timeout_seconds() == 120

    monkeypatch.setenv(refactor_check.TIMEOUT_ENV_VAR, "0")
    assert refactor_check.read_timeout_seconds() == 120


def test_read_timeout_seconds_uses_positive_integer(monkeypatch) -> None:
    monkeypatch.setenv(refactor_check.TIMEOUT_ENV_VAR, "45")

    assert refactor_check.read_timeout_seconds() == 45


def test_build_detector_command_supports_claude() -> None:
    assert refactor_check.build_detector_command("claude") == [
        "claude",
        "--agent",
        "refactor-detector",
        "-p",
        "-",
    ]


def test_build_detector_command_supports_codex() -> None:
    assert refactor_check.build_detector_command("codex") == [
        "codex",
        "exec",
        "--sandbox",
        "read-only",
        "-",
    ]


def test_build_detector_command_rejects_gemini_for_now() -> None:
    assert refactor_check.build_detector_command("gemini") is None


def test_build_detector_prompt_adds_skill_for_codex() -> None:
    prompt = refactor_check.build_detector_prompt("codex", "diff content")

    assert prompt == "/refactor-detector\n\ndiff content"


def test_build_detector_prompt_leaves_other_providers_unchanged() -> None:
    prompt = refactor_check.build_detector_prompt("claude", "diff content")

    assert prompt == "diff content"
