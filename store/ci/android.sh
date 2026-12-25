#!/usr/bin/env bash
# Starts an emulator on a GitHub runner, switches its internet off, runs AppTest and brings the pictures back.
set -euo pipefail
cd "$(dirname "$0")/.."
API=36 IMG="system-images;android-36;google_apis;x86_64" SDK="$ANDROID_HOME" OUT="${OUT:-$PWD/ci-out}"
BIN="$SDK/cmdline-tools/latest/bin"; mkdir -p "$OUT"
export PATH="$SDK/platform-tools:$PATH"   # adb
ID=$(node -p "require('./app.json').appId")

echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
(yes || true) | "$BIN/sdkmanager" --install "$IMG" emulator platform-tools >/dev/null
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"   # avdmanager and the emulator look in different places otherwise
echo no | "$BIN/avdmanager" create avd -f -n klaar -k "$IMG" -d pixel_7
"$SDK/emulator/emulator" -avd klaar -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 >"$OUT/emulator.log" 2>&1 &
timeout 180 adb wait-for-device || { cat "$OUT/emulator.log"; exit 1; }
for _ in $(seq 150); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done
adb shell input keyevent 82
for s in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $s 0; done
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable; adb shell svc data disable

adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
timeout 900 adb shell am instrument -r -w "$ID.test/androidx.test.runner.AndroidJUnitRunner" | tee "$OUT/tests.txt" || true
adb pull "/sdcard/Android/data/$ID/files/pictures" "$OUT/android" || true
adb logcat -d -t 3000 >"$OUT/logcat.txt" || true
adb emu kill || true
grep -q '^OK (' "$OUT/tests.txt" || grep -aE 'Capacitor|AndroidRuntime|klaar' "$OUT/logcat.txt" | cut -c1-400 | tail -150   # why, readable from the job's log
grep -q '^OK (' "$OUT/tests.txt"
