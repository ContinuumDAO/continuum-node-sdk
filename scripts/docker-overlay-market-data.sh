#!/usr/bin/env bash
# Overlay @continuumdao/ctm-market-data when the sibling package is newer than the
# copy npm ci installed from the SDK lock. The same version keeps the lock tarball.
set -euo pipefail

ROOT="${1:-/app}"
cd "$ROOT"

installed_pkg="node_modules/@continuumdao/ctm-market-data/package.json"
sibling_dir="ctm-market-data-sibling"
sibling_pkg="${sibling_dir}/package.json"

if [[ ! -f "$installed_pkg" ]]; then
  echo "docker-overlay-market-data: npm ci did not install @continuumdao/ctm-market-data" >&2
  exit 1
fi

if [[ ! -f "$sibling_pkg" ]]; then
  echo "docker-overlay-market-data: no sibling — keeping the lock version"
  exit 0
fi

# stdout: installed sibling cmp, where cmp is 1 when the sibling is newer.
read -r installed_ver sibling_ver newer <<EOF
$(node -e '
const fs = require("fs");
function parts(value) {
  const [core, pre] = String(value).split("-");
  return { nums: core.split(".").map((part) => parseInt(part, 10) || 0), pre: pre || "" };
}
function cmp(a, b) {
  const left = parts(a);
  const right = parts(b);
  const length = Math.max(left.nums.length, right.nums.length);
  for (let i = 0; i < length; i++) {
    const diff = (left.nums[i] || 0) - (right.nums[i] || 0);
    if (diff) return diff < 0 ? -1 : 1;
  }
  if (left.pre === right.pre) return 0;
  if (!left.pre) return 1;
  if (!right.pre) return -1;
  return left.pre < right.pre ? -1 : 1;
}
const installed = JSON.parse(fs.readFileSync(process.argv[1], "utf8")).version;
const sibling = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).version;
process.stdout.write(installed + " " + sibling + " " + (cmp(sibling, installed) > 0 ? "1" : "0"));
' "$installed_pkg" "$sibling_pkg")
EOF

if [[ "$newer" != "1" ]]; then
  echo "docker-overlay-market-data: sibling ${sibling_ver} is not newer than lock ${installed_ver}"
  exit 0
fi

dist_current() {
  local dist="${sibling_dir}/dist/index.js"
  [[ -f "$dist" && -f "${sibling_dir}/dist/index.d.ts" ]] || return 1
  local changed
  changed="$(find "${sibling_dir}/src" -type f -newer "$dist" -print -quit || true)"
  [[ -z "$changed" ]]
}

if ! dist_current; then
  echo "docker-overlay-market-data: building ctm-market-data ${sibling_ver} from sibling source …"
  if [[ ! -x "${sibling_dir}/node_modules/.bin/tsc" ]]; then
    (cd "$sibling_dir" && npm ci --include=dev --ignore-scripts)
  fi
  (cd "$sibling_dir" && npm run build)
fi

if ! dist_current; then
  echo "docker-overlay-market-data: sibling build did not emit dist/index.js" >&2
  exit 1
fi

dest="node_modules/@continuumdao/ctm-market-data"
echo "docker-overlay-market-data: overlaying ${dest} with sibling ${sibling_ver} (lock was ${installed_ver})"
rm -rf "$dest"
mkdir -p "$dest"
(cd "$sibling_dir" && tar cf - --exclude=node_modules --exclude=.git .) | (cd "$dest" && tar xf -)

node -e '
const path = require("path");
const { createRequire } = require("module");
const req = createRequire(path.resolve(process.argv[1]));
req.resolve("zod");
req.resolve("fast-technical-indicators");
' "$dest/package.json"

echo "docker-overlay-market-data: ${dest} is now ${sibling_ver}"
