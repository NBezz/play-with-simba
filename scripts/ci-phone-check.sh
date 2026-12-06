#!/usr/bin/env bash
# Reads the phone check's lines (mobile/smoke/smoke.js) from the app's log while it runs in the iPhone simulator or
# the Android emulator, takes a screenshot at each SHOT, and fails on any FAIL or when DONE never comes.
#   scripts/ci-phone-check.sh ios <path to App.app>
#   scripts/ci-phone-check.sh android <path to app-debug.apk>
set -u
kind=$1; app=$2; out=phone-check; mkdir -p "$out"; log="$out/app.log"; : > "$log"
if [ "$kind" = ios ]; then
  dev=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; ph=[x for k in sorted(d, reverse=True) if 'iOS' in k for x in d[k] if x['name'].startswith('iPhone')]; print(next((x for x in ph if 'Pro' in x['name']), ph[0])['udid'])")
  xcrun simctl boot "$dev"; xcrun simctl bootstatus "$dev" -b >/dev/null
  xcrun simctl install "$dev" "$app"
  xcrun simctl launch --terminate-running-process --stdout="$log" --stderr="$log" "$dev" com.tsamerethashivyon.simba
  shot() { xcrun simctl io "$dev" screenshot "$out/$1.png" >/dev/null 2>&1; }
  read_log() { cat "$log"; }
else
  adb install -r "$app" >/dev/null; adb logcat -c
  adb shell am start -n com.tsamerethashivyon.simba/.MainActivity >/dev/null
  shot() { adb exec-out screencap -p > "$out/$1.png"; }
  read_log() { adb logcat -d -v raw -s Capacitor/Console:* Capacitor:* chromium:* 2>/dev/null; }
fi
taken=0; deadline=$((SECONDS + 420))
while [ $SECONDS -lt $deadline ]; do
  lines=$(read_log | grep -o 'SIMBA-SMOKE.*')
  n=$(printf '%s\n' "$lines" | grep -c 'SIMBA-SMOKE SHOT')
  while [ "$taken" -lt "$n" ]; do taken=$((taken + 1)); name=$(printf '%s\n' "$lines" | grep 'SIMBA-SMOKE SHOT' | sed -n "${taken}p" | awk '{print $3"-"$4}'); sleep 1; shot "$name"; done
  if printf '%s\n' "$lines" | grep -q 'SIMBA-SMOKE DONE'; then break; fi
  sleep 2
done
read_log > "$out/full.log" 2>/dev/null
printf '%s\n' "$lines" | tee "$out/result.txt"
if ! grep -q 'SIMBA-SMOKE DONE' "$out/result.txt"; then echo "::error::the phone check did not finish (see the screenshots)"; shot timeout; exit 1; fi
if grep -q 'SIMBA-SMOKE FAIL' "$out/result.txt"; then echo "::error::$(grep 'SIMBA-SMOKE FAIL' "$out/result.txt" | head -3 | tr '\n' ' ')"; exit 1; fi
echo "phone check: all passed"
