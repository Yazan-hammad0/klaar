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
for _ in $(seq 60); do xcrun simctl io "$ID" screenshot "$WORK/awake.png" >/dev/null 2>&1 && break; sleep 2; done   # ready to be photographed
xcrun simctl ui "$ID" appearance light
xcrun simctl status_bar "$ID" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularBars 4 || true
CODE=0
run(){   # name of the pass, then xcodebuild's own words
  local pass="$1"; shift
  xcodebuild "$@" -project ios/App/App.xcodeproj -scheme App -destination "id=$ID" -derivedDataPath "$WORK" -resultBundlePath "$RUN-$pass.xcresult" \
    CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO -skipPackagePluginValidation > "$OUT/$pass.log" 2>&1 || CODE=1
  echo "--- $pass"
  grep -E "error:|Test Case .*(passed|failed)|AUDIT|\*\* " "$OUT/$pass.log" | sort -u | head -150 || true
  xcrun xcresulttool export attachments --path "$RUN-$pass.xcresult" --output-path "$RUN-$pass-raw" >/dev/null 2>&1 || true
  python3 - "$RUN-$pass-raw" "$OUT" <<'PY'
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
}
run build build-for-testing
[ $CODE = 0 ] || exit 1
# Open Klaar three times before anything is timed. The first time a fresh simulator is busy with itself (4 to 60 seconds on the
# same app); the second and third show how fast the app is. If those are slow too, the app is the problem.
APP=$(node -p "require('./app.json').appId")
xcrun simctl install "$ID" "$WORK/Build/Products/Debug-iphonesimulator/App.app"
for n in 1 2 3; do
  : > "$WORK/ready-$n.txt"
  xcrun simctl launch --terminate-running-process --stderr="$WORK/ready-$n.txt" "$ID" "$APP" >/dev/null || true
  for _ in $(seq 120); do grep -q KLAAR_READY "$WORK/ready-$n.txt" && break; sleep 1; done
  echo "Opening $n: $(grep KLAAR_READY "$WORK/ready-$n.txt" || echo 'not ready after 2 minutes')"
done
xcrun simctl terminate "$ID" "$APP" || true
run light test-without-building
xcrun simctl ui "$ID" appearance dark
TEST_RUNNER_KLAAR_MODE=dark run dark test-without-building -only-testing:AppUITests/ScreenTests/testB_Screens -only-testing:AppUITests/ScreenTests/testC_MockExamAndItsTimer
exit $CODE
