#!/usr/bin/env python3
"""Install this boilerplate into a target repository.

Copies shared infrastructure (scripts, hooks, docker-compose, etc.) and the
chosen language layer into a flat target directory.  Makefiles, pyproject.toml,
.gitignore, and .env.example are *merged* rather than copied so the output
contains both infrastructure and language-specific configuration in one file.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import tomllib
from pathlib import Path

SOURCE_ROOT = Path(__file__).resolve().parent.parent
SOURCE_TEMPLATE = SOURCE_ROOT / "templates" / "AI.md.template"
PLACEHOLDER_PACKAGE = "boilerplate"
AI_FILENAME = "AI.md"

# Filenames used across merging and patching
MAKEFILE = "Makefile"
GITIGNORE = ".gitignore"
ENV_EXAMPLE = ".env.example"
PYPROJECT = "pyproject.toml"
SONAR_PROPERTIES = "sonar-project.properties"
PHONY_PREFIX = ".PHONY:"

# Root paths that are never copied to the target
EXCLUDED_ROOT_PATHS = {
    Path(AI_FILENAME),
    Path("CLAUDE.md"),
    Path("AGENTS.md"),
}

# Directories at root level that are shared infra (copied to target)
SHARED_DIRS = {"scripts", "hooks", ".ai", ".claude", ".codex"}

# Files at root level that are shared infra (copied to target)
SHARED_FILES = {"docker-compose.yml"}

# Files that are *merged* not plain-copied — handled separately
MERGED_FILENAMES = {MAKEFILE, GITIGNORE, ENV_EXAMPLE, PYPROJECT}

# Root Makefile targets to exclude from the merged output (boilerplate-only)
# check/test are provided by the language Makefile — root's versions are only
# for developing the boilerplate itself.
BOILERPLATE_ONLY_TARGETS = {"install-repo", "install-repo-help", "check", "test"}


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Install this boilerplate into a target repository."
    )
    parser.add_argument("target", help="Path to the target repository")
    parser.add_argument(
        "--language",
        required=True,
        help="Language preset to install (e.g. python, react-native)",
    )
    parser.add_argument("--project-name", help="Override the project metadata name")
    parser.add_argument("--package-name", help="Override the package name")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview actions without writing files",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Allow overwriting generated target paths",
    )
    return parser.parse_args(argv)


# ---------------------------------------------------------------------------
# Name helpers
# ---------------------------------------------------------------------------

def sanitize_name(name: str, *, for_package: bool) -> str:
    sanitized = re.sub(r"\W+", "_", name.strip().lower())
    sanitized = re.sub(r"_+", "_", sanitized).strip("_")
    if not sanitized:
        raise ValueError("name is empty after sanitization")
    if sanitized[0].isdigit():
        sanitized = f"pkg_{sanitized}"
    if for_package and not sanitized.isidentifier():
        raise ValueError(f"invalid package name after sanitization: {sanitized}")
    return sanitized


def derive_names(
    target_root: Path,
    project_name: str | None,
    package_name: str | None,
) -> tuple[str, str]:
    base_name = target_root.name
    resolved_project_name = sanitize_name(project_name or base_name, for_package=False)
    resolved_package_name = sanitize_name(package_name or base_name, for_package=True)
    return resolved_project_name, resolved_package_name


# ---------------------------------------------------------------------------
# Language discovery
# ---------------------------------------------------------------------------

def discover_languages(source_root: Path) -> list[str]:
    """Return language names whose directories contain a Makefile."""
    languages = []
    skip_dirs = {
        "scripts", "hooks", "templates", "tests", "docs", "src",
        ".ai", ".claude", ".codex",
    }
    for child in sorted(source_root.iterdir()):
        if not child.is_dir():
            continue
        if child.name.startswith(".") or child.name in skip_dirs:
            continue
        if (child / MAKEFILE).exists():
            languages.append(child.name)
    return languages


def validate_language(source_root: Path, language: str) -> Path:
    """Return the language directory path or raise."""
    lang_dir = source_root / language
    if not lang_dir.is_dir():
        available = discover_languages(source_root)
        raise ValueError(
            f"language '{language}' not found. "
            f"Available: {', '.join(available) or 'none'}"
        )
    if not (lang_dir / MAKEFILE).exists():
        raise ValueError(f"language directory '{language}' has no Makefile")
    return lang_dir


# ---------------------------------------------------------------------------
# Safety
# ---------------------------------------------------------------------------

def ensure_safe_target(source_root: Path, target_root: Path) -> None:
    if source_root.resolve() == target_root.resolve():
        raise ValueError("target path cannot be the boilerplate repository itself")


# ---------------------------------------------------------------------------
# Makefile merging
# ---------------------------------------------------------------------------

def _is_phony_line(line: str) -> bool:
    return line.startswith(PHONY_PREFIX)


def _parse_makefile_phony(content: str) -> set[str]:
    """Extract target names from .PHONY lines."""
    targets: set[str] = set()
    for line in content.splitlines():
        if _is_phony_line(line):
            targets.update(line.removeprefix(PHONY_PREFIX).split())
    return targets


def _remove_targets(content: str, targets_to_remove: set[str]) -> str:
    """Remove named make targets (and their recipe lines) from content."""
    lines = content.splitlines(keepends=True)
    result: list[str] = []
    skip = False
    for line in lines:
        stripped = line.rstrip()
        if _is_target_definition(stripped):
            target_name = stripped.split(":")[0].strip()
            skip = target_name in targets_to_remove
            if skip:
                continue
        elif skip:
            if stripped == "" or stripped[0] in ("\t", " "):
                continue
            skip = False
        if not skip:
            result.append(line)
    return "".join(result)


def _is_target_definition(stripped: str) -> bool:
    """Check if a line defines a make target (non-indented, contains colon)."""
    return bool(stripped) and not stripped[0].isspace() and ":" in stripped


def _filter_phony_line(content: str, targets_to_remove: set[str]) -> str:
    """Remove specific targets from .PHONY lines."""
    lines = content.splitlines(keepends=True)
    result: list[str] = []
    for line in lines:
        if _is_phony_line(line):
            original_targets = line.removeprefix(PHONY_PREFIX).split()
            kept = [t for t in original_targets if t not in targets_to_remove]
            if kept:
                result.append(f"{PHONY_PREFIX} {' '.join(kept)}\n")
        else:
            result.append(line)
    return "".join(result)


def _strip_phony_lines(content: str) -> str:
    """Return content with all .PHONY lines removed."""
    return "\n".join(
        line for line in content.splitlines()
        if not _is_phony_line(line)
    ).strip()


def merge_makefiles(root_content: str, lang_content: str) -> str:
    """Merge root (infra) and language Makefiles into one.

    - Strips boilerplate-only targets from root
    - Combines .PHONY declarations
    - Concatenates root targets first, then language targets
    """
    cleaned_root = _remove_targets(root_content, BOILERPLATE_ONLY_TARGETS)
    cleaned_root = _filter_phony_line(cleaned_root, BOILERPLATE_ONLY_TARGETS)

    root_phony = _parse_makefile_phony(cleaned_root) - BOILERPLATE_ONLY_TARGETS
    lang_phony = _parse_makefile_phony(lang_content)
    all_phony = root_phony | lang_phony

    root_body = _strip_phony_lines(cleaned_root)
    lang_body = _strip_phony_lines(lang_content)

    phony_line = f"{PHONY_PREFIX} {' '.join(sorted(all_phony))}"
    return f"{phony_line}\n\n{root_body}\n\n{lang_body}\n"


# ---------------------------------------------------------------------------
# pyproject.toml merging
# ---------------------------------------------------------------------------

def _read_toml(path: Path) -> dict:
    with open(path, "rb") as f:
        return tomllib.load(f)


def _deep_merge(base: dict, overlay: dict) -> dict:
    """Recursively merge overlay into base. Overlay wins on conflicts."""
    merged = dict(base)
    for key, value in overlay.items():
        if key in merged and isinstance(merged[key], dict) and isinstance(value, dict):
            merged[key] = _deep_merge(merged[key], value)
        else:
            merged[key] = value
    return merged


def _format_toml_value(value: object) -> str:
    """Format a single TOML value as a string."""
    if isinstance(value, str):
        return f'"{value}"'
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, list):
        if all(isinstance(v, str) for v in value) and len(value) > 2:
            items = ",\n    ".join(f'"{v}"' for v in value)
            return f"[\n    {items},\n]"
        return "[" + ", ".join(_format_toml_value(v) for v in value) + "]"
    if isinstance(value, dict):
        pairs = ", ".join(f"{k} = {_format_toml_value(v)}" for k, v in value.items())
        return "{" + pairs + "}"
    return str(value)


def _emit_section(lines: list[str], section: str, items: dict) -> None:
    """Emit a [section] header and its key = value pairs."""
    lines.append("")
    lines.append(f"[{section}]")
    for k, v in items.items():
        lines.append(f"{k} = {_format_toml_value(v)}")


def _format_toml(data: dict, prefix: str = "") -> str:
    """Format a dict as TOML text.

    Simple serializer — handles the subset used in pyproject.toml.
    """
    lines: list[str] = []
    for key, value in data.items():
        if not isinstance(value, dict):
            lines.append(f"{key} = {_format_toml_value(value)}")

    for key, value in data.items():
        if not isinstance(value, dict):
            continue
        section = f"{prefix}.{key}" if prefix else key
        _format_toml_section(lines, section, value)

    return "\n".join(lines)


def _format_toml_section(lines: list[str], section: str, value: dict) -> None:
    """Format a single TOML table section, recursing into sub-tables."""
    simple_items = {k: v for k, v in value.items() if not isinstance(v, dict)}
    nested_items = {k: v for k, v in value.items() if isinstance(v, dict)}

    if nested_items:
        if simple_items:
            _emit_section(lines, section, simple_items)
        sub_text = _format_toml(nested_items, prefix=section)
        if sub_text.strip():
            lines.append(sub_text)
    else:
        _emit_section(lines, section, value)


def merge_pyproject(root_data: dict, lang_data: dict) -> str:
    """Merge root and language pyproject.toml dicts into one TOML string.

    Language data is the base; root overlays infrastructure config like
    [tool.refactor-check].
    """
    merged = _deep_merge(lang_data, {
        "tool": root_data.get("tool", {}),
    })
    # Language [project], [build-system], [dependency-groups] take precedence
    for key in ("project", "build-system", "dependency-groups"):
        if key in lang_data:
            merged[key] = lang_data[key]
    return _format_toml(merged) + "\n"


# ---------------------------------------------------------------------------
# .gitignore / .env.example merging
# ---------------------------------------------------------------------------

def merge_lines_deduplicated(base_text: str, overlay_text: str) -> str:
    """Merge two text files, deduplicating lines while preserving order and comments."""
    seen: set[str] = set()
    result: list[str] = []

    for line in base_text.splitlines():
        stripped = line.strip()
        if stripped in seen and stripped and not stripped.startswith("#"):
            continue
        seen.add(stripped)
        result.append(line)

    if result and overlay_text.strip():
        result.append("")

    for line in overlay_text.splitlines():
        stripped = line.strip()
        if stripped in seen and stripped and not stripped.startswith("#"):
            continue
        seen.add(stripped)
        result.append(line)

    return "\n".join(result) + "\n"


# ---------------------------------------------------------------------------
# File operations
# ---------------------------------------------------------------------------

def maybe_remove(path: Path, *, force: bool, dry_run: bool) -> None:
    if not path.exists():
        return
    if not force:
        raise ValueError(f"target path already exists: {path}")
    if dry_run:
        return
    if path.is_dir() and not path.is_symlink():
        shutil.rmtree(path)
        return
    path.unlink()


def collect_conflicts(target_root: Path, paths: list[Path]) -> list[Path]:
    return [target_root / p for p in paths if (target_root / p).exists()]


# ---------------------------------------------------------------------------
# Copying
# ---------------------------------------------------------------------------

def copy_shared_files(
    source_root: Path,
    target_root: Path,
    *,
    force: bool,
    dry_run: bool,
) -> list[str]:
    """Copy shared infrastructure files/dirs to target."""
    actions: list[str] = []

    for dirname in sorted(SHARED_DIRS):
        src = source_root / dirname
        if not src.is_dir():
            continue
        dst = target_root / dirname
        maybe_remove(dst, force=force, dry_run=dry_run)
        actions.append(f"copy {dirname}/")
        if not dry_run:
            shutil.copytree(src, dst, dirs_exist_ok=True)

    for filename in sorted(SHARED_FILES):
        src = source_root / filename
        if not src.is_file():
            continue
        dst = target_root / filename
        maybe_remove(dst, force=force, dry_run=dry_run)
        actions.append(f"copy {filename}")
        if not dry_run:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)

    return actions


SKIP_LANG_DIRS = {"node_modules", ".venv", "__pycache__", ".expo", "coverage", ".scannerwork"}


def _is_inside_shared_dir(relative: Path) -> bool:
    """Return True if the relative path falls inside a shared directory."""
    return len(relative.parts) > 1 and relative.parts[0] in SHARED_DIRS


def _is_inside_skipped_dir(relative: Path) -> bool:
    """Return True if the relative path falls inside a generated/environment directory."""
    return any(part in SKIP_LANG_DIRS for part in relative.parts)


def copy_language_files(
    lang_dir: Path,
    target_root: Path,
    *,
    force: bool,
    dry_run: bool,
) -> list[str]:
    """Copy language-specific files to target root (flat), skipping merged files.

    Files inside shared directories (e.g. .ai/) are treated as intentional
    overrides — they replace the shared version without requiring --force.
    """
    actions: list[str] = []
    for item in sorted(lang_dir.rglob("*")):
        if not item.is_file():
            continue
        relative = item.relative_to(lang_dir)
        if _is_inside_skipped_dir(relative):
            continue
        if relative.name in MERGED_FILENAMES and len(relative.parts) == 1:
            continue
        dst = target_root / relative
        is_override = _is_inside_shared_dir(relative)
        if is_override:
            maybe_remove(dst, force=True, dry_run=dry_run)
            actions.append(f"override {relative}")
        else:
            maybe_remove(dst, force=force, dry_run=dry_run)
            actions.append(f"copy {relative}")
        if not dry_run:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(item, dst)
    return actions


def copy_ai_template(target_root: Path, *, force: bool, dry_run: bool) -> str:
    target_path = target_root / AI_FILENAME
    maybe_remove(target_path, force=force, dry_run=dry_run)
    if not dry_run:
        target_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(SOURCE_TEMPLATE, target_path)
    return "copy templates/AI.md.template -> AI.md"


# ---------------------------------------------------------------------------
# Package renaming (Python-specific)
# ---------------------------------------------------------------------------

def rename_package_dir(
    target_root: Path,
    package_name: str,
    *,
    force: bool,
    dry_run: bool,
) -> str:
    if package_name == PLACEHOLDER_PACKAGE:
        return f"keep src/{PLACEHOLDER_PACKAGE}"

    source_dir = target_root / "src" / PLACEHOLDER_PACKAGE
    target_dir = target_root / "src" / package_name
    if not dry_run and not source_dir.exists():
        raise ValueError(f"expected scaffold path is missing: {source_dir}")
    maybe_remove(target_dir, force=force, dry_run=dry_run)
    if not dry_run:
        target_dir.parent.mkdir(parents=True, exist_ok=True)
        source_dir.rename(target_dir)
    return f"rename src/{PLACEHOLDER_PACKAGE} -> src/{package_name}"


# ---------------------------------------------------------------------------
# Name patching
# ---------------------------------------------------------------------------

PACKAGE_JSON = "package.json"
APP_JSON = "app.json"


def _make_patch_action(filename: str, label: str) -> str:
    return f"patch {filename} name -> {label}"


def patch_pyproject_name(target_root: Path, project_name: str, dry_run: bool) -> str:
    """Replace the placeholder project name in pyproject.toml."""
    if dry_run:
        return _make_patch_action(PYPROJECT, project_name)
    path = target_root / PYPROJECT
    content = path.read_text()
    patched = content.replace(
        f'name = "{PLACEHOLDER_PACKAGE}"',
        f'name = "{project_name}"',
    )
    path.write_text(patched)
    return _make_patch_action(PYPROJECT, project_name)


def patch_package_json(target_root: Path, package_name: str, dry_run: bool) -> str:
    """Replace the package name in package.json if it exists."""
    path = target_root / PACKAGE_JSON
    if not path.exists() and not dry_run:
        return f"skip {PACKAGE_JSON} (not found)"
    if dry_run:
        return _make_patch_action(PACKAGE_JSON, package_name)
    data = json.loads(path.read_text())
    data["name"] = package_name
    path.write_text(json.dumps(data, indent=2) + "\n")
    return _make_patch_action(PACKAGE_JSON, package_name)


def patch_app_json(target_root: Path, project_name: str, dry_run: bool) -> str:
    """Replace the app name in app.json if it exists."""
    path = target_root / APP_JSON
    if not path.exists() and not dry_run:
        return f"skip {APP_JSON} (not found)"
    if dry_run:
        return _make_patch_action(APP_JSON, project_name)
    data = json.loads(path.read_text())
    if "expo" in data:
        data["expo"]["name"] = project_name
        slug = re.sub(r"\W+", "-", project_name.lower()).strip("-")
        data["expo"]["slug"] = slug
    path.write_text(json.dumps(data, indent=2) + "\n")
    return _make_patch_action(APP_JSON, project_name)


# ---------------------------------------------------------------------------
# Merge helpers (reduce install_repo complexity)
# ---------------------------------------------------------------------------

def _merge_file(
    source_root: Path,
    lang_dir: Path,
    target_root: Path,
    filename: str,
    *,
    force: bool,
    dry_run: bool,
) -> str:
    """Merge a root + language text file via line deduplication."""
    root_text = (source_root / filename).read_text()
    lang_path = lang_dir / filename
    lang_text = lang_path.read_text() if lang_path.exists() else ""
    merged = merge_lines_deduplicated(root_text, lang_text)
    dst = target_root / filename
    maybe_remove(dst, force=force, dry_run=dry_run)
    if not dry_run:
        dst.write_text(merged)
    return f"merge {filename} (root + language)"


def _handle_pyproject(
    source_root: Path,
    lang_dir: Path,
    target_root: Path,
    language: str,
    *,
    force: bool,
    dry_run: bool,
) -> str:
    """Merge or copy pyproject.toml depending on language."""
    root_toml = _read_toml(source_root / PYPROJECT)
    lang_pyproject_path = lang_dir / PYPROJECT
    dst = target_root / PYPROJECT
    maybe_remove(dst, force=force, dry_run=dry_run)

    if language == "python" and lang_pyproject_path.exists():
        lang_toml = _read_toml(lang_pyproject_path)
        merged_text = merge_pyproject(root_toml, lang_toml)
        if not dry_run:
            dst.write_text(merged_text)
        return f"merge {PYPROJECT} (root + python)"

    if not dry_run:
        shutil.copy2(source_root / PYPROJECT, dst)
    return f"copy {PYPROJECT} (root only)"


# ---------------------------------------------------------------------------
# Main orchestrator
# ---------------------------------------------------------------------------

def install_repo(
    target_root: Path,
    language: str,
    project_name: str | None = None,
    package_name: str | None = None,
    force: bool = False,
    dry_run: bool = False,
) -> list[str]:
    ensure_safe_target(SOURCE_ROOT, target_root)
    lang_dir = validate_language(SOURCE_ROOT, language)
    resolved_project_name, resolved_package_name = derive_names(
        target_root, project_name, package_name,
    )

    actions = [
        f"target {target_root}",
        f"language {language}",
        f"project_name {resolved_project_name}",
        f"package_name {resolved_package_name}",
    ]
    if dry_run:
        actions.append("dry_run true")
    if force:
        actions.append("force true")

    # 1. Copy shared infra
    actions.extend(copy_shared_files(
        SOURCE_ROOT, target_root, force=force, dry_run=dry_run,
    ))

    # 2. Copy AI template
    actions.append(copy_ai_template(target_root, force=force, dry_run=dry_run))

    # 3. Copy language files (non-merged)
    actions.extend(copy_language_files(
        lang_dir, target_root, force=force, dry_run=dry_run,
    ))

    # 4. Merge Makefiles
    root_makefile = (SOURCE_ROOT / MAKEFILE).read_text()
    lang_makefile = (lang_dir / MAKEFILE).read_text()
    merged_makefile = merge_makefiles(root_makefile, lang_makefile)
    dst_makefile = target_root / MAKEFILE
    maybe_remove(dst_makefile, force=force, dry_run=dry_run)
    if not dry_run:
        dst_makefile.write_text(merged_makefile)
    actions.append(f"merge {MAKEFILE} (root + language)")

    # 5–6. Merge .gitignore and .env.example
    opts = {"force": force, "dry_run": dry_run}
    actions.append(_merge_file(SOURCE_ROOT, lang_dir, target_root, GITIGNORE, **opts))
    actions.append(_merge_file(SOURCE_ROOT, lang_dir, target_root, ENV_EXAMPLE, **opts))

    # 7. Merge or copy pyproject.toml
    actions.append(_handle_pyproject(
        SOURCE_ROOT, lang_dir, target_root, language, **opts,
    ))

    # 8. Patch names
    actions.append(patch_pyproject_name(target_root, resolved_project_name, dry_run))
    if language == "python":
        actions.append(rename_package_dir(
            target_root, resolved_package_name, force=force, dry_run=dry_run,
        ))
    else:
        actions.append(patch_package_json(target_root, resolved_package_name, dry_run))
        actions.append(patch_app_json(target_root, resolved_project_name, dry_run))

    return actions


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        actions = install_repo(
            Path(args.target).resolve(),
            language=args.language,
            project_name=args.project_name,
            package_name=args.package_name,
            force=args.force,
            dry_run=args.dry_run,
        )
    except ValueError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    for action in actions:
        print(action)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
