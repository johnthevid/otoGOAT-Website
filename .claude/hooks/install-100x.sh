#!/usr/bin/env bash
# Installs the pinned 100x release in Claude Code cloud sessions, then sets the judge.
# Runs from the SessionStart hook in .claude/settings.json. Safe to run by hand and to run again.
# To update: change VERSION and SHA256 to the values in the release's docs/install.md,
# and refresh the skill copies in .claude/skills from the same release.
set -euo pipefail

VERSION="0.2.0"
SHA256="cac676c7317f21c1a6bfa846460b706181edfcc3fbe3ac9e8b719312a50d8ed1"
FILE="100x-engineer-skill-${VERSION}.tgz"
URL="https://github.com/DeadInternetStudios/100x-engineer-skill/releases/download/v${VERSION}/${FILE}"

# Cloud sessions only. On anyone's own computer this does nothing.
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

fail() {
  echo "install-100x: $*" >&2
  exit 1
}

# Skip when this exact script already finished here. The stamp is written last.
stamp="${X100_HOME:-$HOME/.100x}/.install-100x.sha256"
self="$(sha256sum < "${BASH_SOURCE[0]}")"
if command -v 100x >/dev/null 2>&1 && [ "$(cat "$stamp" 2>/dev/null || true)" = "$self" ]; then
  exit 0
fi

node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)' 2>/dev/null \
  || fail "Node 22 or newer is needed. Nothing was installed."

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

curl -fsSL --proto '=https' --retry 3 --max-time 120 -o "$tmp/$FILE" "$URL" \
  || fail "the download failed. Nothing was installed."
echo "$SHA256  $tmp/$FILE" | sha256sum --check --status - \
  || fail "the checksum does not match. Nothing was installed."

npm install -g --ignore-scripts --no-audit --no-fund "$tmp/$FILE" >&2 || fail "npm install failed."
hash -r
100x install >&2 || fail "100x install did not finish."

# The judge is always a Claude model, and never Claude Fable. CLAUDE.md has the full rule.
100x config role review --model claude-opus-5-6 --option effort=medium --global >&2
100x config role fallback --model claude-sonnet-5-6 --option effort=high --global >&2

echo "$self" > "$stamp"
echo "100x $VERSION is installed."
