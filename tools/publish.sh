#!/bin/sh
# Builds the web version and puts it on the gh-pages branch, which GitHub Pages serves. sh tools/publish.sh
set -e
cd "$(dirname "$0")/.."
npm run web
touch dist-web/.nojekyll
export GIT_INDEX_FILE="$(mktemp -d)/index"
git --work-tree=dist-web add -A -f .
tree=$(git write-tree)
unset GIT_INDEX_FILE
commit=$(git commit-tree "$tree" -m "Publish $(git rev-parse --short HEAD)")
git push -f origin "$commit:refs/heads/gh-pages"
