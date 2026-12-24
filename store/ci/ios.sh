#!/usr/bin/env bash
# Builds the app for the simulator (no signing), runs the tests inside and outside the app on an iPhone or iPad, and collects the pictures.
#   store/ci/ios.sh "iPhone 17 Pro" iphone
# Working files stay in ios/DerivedData; only the log and the pictures go to ci-out.
set -euo pipefail
cd "$(dirname "$0")/.."
DEVICE="$1"
TAG="$2"
OUT="$PWD/ci-out/$TAG"
WORK="$PWD/ios/DerivedData"
RUN="$WORK/$TAG-$(date +%s)"
mkdir -p "$OUT" "$WORK"
ID=$(xcrun simctl list devices available -j | python3 -c 'import json,sys; n=sys.argv[1]; d=[x for r,l in sorted(json.load(sys.stdin)["devices"].items()) if "iOS" in r for x in l if x["name"]==n]; print(d[-1]["udid"])' "$DEVICE")
(cd ios/App && xcodegen --quiet)
xcrun simctl boot "$ID" || true
xcrun simctl bootstatus "$ID" -b >/dev/null
xcrun simctl status_bar "$ID" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularBars 4 || true
set +e
xcodebuild test -project ios/App/App.xcodeproj -scheme App -destination "id=$ID" -derivedDataPath "$WORK" -resultBundlePath "$RUN.xcresult" \
  CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO -skipPackagePluginValidation > "$OUT/build.log" 2>&1
CODE=$?
grep -E "error:|Test Case .*(passed|failed)|AUDIT|\*\* " "$OUT/build.log" | sort -u | head -150
xcrun xcresulttool export attachments --path "$RUN.xcresult" --output-path "$RUN-raw" >/dev/null 2>&1
python3 - "$RUN-raw" "$OUT" <<'PY'
import json, re, shutil, sys
from pathlib import Path
raw, out = map(Path, sys.argv[1:])
m = raw / "manifest.json"
for t in json.loads(m.read_text()) if m.exists() else []:
    for a in t["attachments"]:
        name = re.sub(r"_\d+_[0-9A-F-]{36}(?=\.)", "", a["suggestedHumanReadableName"])
        if name.startswith(("screen-", "widget-", "timer")):
            shutil.copy(raw / a["exportedFileName"], out / name)
PY
exit $CODE
