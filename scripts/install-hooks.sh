#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"
HOOKS_DIR="$REPO_ROOT/hooks"
GIT_HOOKS_DIR="$(git rev-parse --git-common-dir)/hooks"

for hook in "$HOOKS_DIR"/*; do
    hook_name="$(basename "$hook")"
    target="$GIT_HOOKS_DIR/$hook_name"
    ln -sf "$hook" "$target"
    echo "  linked: $hook_name"
done

echo "✓ hooks installed"
