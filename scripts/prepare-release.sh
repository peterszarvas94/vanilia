#!/bin/sh
set -eu

if [ "$#" -ne 1 ] || ! printf '%s\n' "$1" | grep -Eq '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'; then
  echo 'Usage: npm run release:prepare -- <major.minor.patch>' >&2
  exit 1
fi

npm version "$1" --no-git-tag-version
npm run build
npm run check
npm test
