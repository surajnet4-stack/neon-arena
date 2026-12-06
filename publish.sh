#!/usr/bin/env bash
# Publish NEON ARENA to GitHub Pages.
# Requires an authenticated gh CLI:  gh auth login
set -euo pipefail
cd "$(dirname "$0")"

GH="${GH:-gh}"
REPO="${1:-neon-arena}"

if ! "$GH" auth status >/dev/null 2>&1; then
  echo "gh is not logged in. Run: $GH auth login" >&2
  exit 1
fi

OWNER="$("$GH" api user -q .login)"
echo "Publishing to github.com/$OWNER/$REPO"

if "$GH" repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  echo "Repository exists, pushing main."
  git remote remove origin 2>/dev/null || true
  git remote add origin "https://github.com/$OWNER/$REPO.git"
  git push -u origin main
else
  "$GH" repo create "$REPO" --public --source=. --remote=origin --push \
    --description "NEON ARENA - 3D WebGL fighting game"
fi

# Actions-based Pages (falls back to updating an existing Pages site)
"$GH" api -X POST "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 ||
  "$GH" api -X PATCH "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 || true

"$GH" workflow run pages.yml -R "$OWNER/$REPO" >/dev/null 2>&1 || true

echo
echo "Repo:    https://github.com/$OWNER/$REPO"
echo "Game:    https://$OWNER.github.io/$REPO/"
echo "Actions: https://github.com/$OWNER/$REPO/actions"
