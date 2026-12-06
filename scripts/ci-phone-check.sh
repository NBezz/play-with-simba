#!/usr/bin/env bash
# Reads the phone check's lines (mobile/smoke/smoke.js) from the app's log while it runs in the iPhone simulator or
# the Android emulator, takes a screenshot at each SHOT, and fails on any FAIL or when DONE never comes.
#   scripts/ci-phone-check.sh ios <path to App.app>
#   scripts/ci-phone-check.sh android <path to app-debug.apk>
set -u
kind=$1; app=$2; out="$PWD/phone-check"; mkdir -p "$out"; log="$out/app.log"; : > "$log"   # full paths: the simulator cannot write to a relative one
if [ "$kind" = ios ]; then
  dev=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; ph=[x for k in sorted(d, reverse=True) if 'iOS' in k for x in d[k] if x['name'].startswith('iPhone')]; print(next((x for x in ph if 'Pro' in x['name']), ph[0])['udid'])")
  xcrun simctl boot "$dev"; xcrun simctl bootstatus "$dev" -b >/dev/null
  # the simulator opens only signed apps; "sign to run locally" needs no Apple account
  codesign --force --deep --sign - "$app"
  xcrun simctl install "$dev" "$app"
  sleep 15   # the home screen may still be starting after the boot is reported
  for try in 1 2 3 4 5; do
    xcrun simctl launch --terminate-running-process --stdout="$log" --stderr="$log" "$dev" com.tsamerethashivyon.simba && break
    echo "launch try $try refused, waiting"; sleep 20
    if [ "$try" = 2 ]; then
      echo "::group::why the simulator refuses (its own log)"
      xcrun simctl listapps "$dev" 2>/dev/null | grep -A3 -i simba | head -8
      plutil -p "$app/Info.plist" | grep -E "CFBundleIdentifier|CFBundleExecutable|MinimumOSVersion|UIDeviceFamily|UIRequiredDeviceCapabilities" -A2
      file "$app/App" 2>/dev/null; codesign -dv "$app" 2>&1 | head -5
      xcrun simctl spawn "$dev" log show --last 3m --style compact --predicate 'eventMessage CONTAINS[c] "simba" OR process == "App"' 2>/dev/null | grep -iE "deny|denied|fail|error|reason|crash|exit|launch" | tail -40
      echo "::endgroup::"
    fi
  done
  shot() { xcrun simctl io "$dev" screenshot "$out/$1.png" >/dev/null 2>&1; }
  # the app's console lines go to the simulator's system log (and, in some versions, to the app's own output)
  # the check's lines, from the app's own settings (Capacitor keeps them as "CapacitorStorage.<key>")
  # (the app's settings file inside its own data folder on the simulator)
  read_log() { local c; c=$(xcrun simctl get_app_container "$dev" com.tsamerethashivyon.simba data 2>/dev/null) || return 0
    python3 - "$c/Library/Preferences/com.tsamerethashivyon.simba.plist" <<'PY' 2>/dev/null
import plistlib, sys
try: print(plistlib.load(open(sys.argv[1], 'rb')).get('CapacitorStorage.smoke-log', '').replace(' ;; ', '\n'))
except Exception: pass
PY
  }
  alive() { xcrun simctl spawn "$dev" launchctl list 2>/dev/null | grep -c simba; }
else
  timeout 180 adb install -r "$app" >/dev/null || { echo "::error::the app did not install on the emulator"; exit 1; }; adb logcat -c
  adb shell am start -n com.tsamerethashivyon.simba/.MainActivity; sleep 5; echo "started: $(alive)"
  shot() { timeout 30 adb exec-out screencap -p > "$out/$1.png"; }
  # the check's lines, from the app's own settings file (readable in a debug build)
  alive() { echo "emulator: $(pgrep -f qemu-system >/dev/null && echo running || echo GONE) devices: $(adb devices | tail -n +2 | tr '\n' ' ') app pid: $(timeout 10 adb shell pidof com.tsamerethashivyon.simba 2>/dev/null)"; }
  read_log() { timeout 20 adb shell run-as com.tsamerethashivyon.simba cat shared_prefs/CapacitorStorage.xml 2>/dev/null | grep -o '<string name="smoke-log">[^<]*' | sed 's/^<string name="smoke-log">//; s/ ;; /\n/g'; }
fi
# a small copy of each screenshot also goes into the log as text (between SHOT-JPEG lines), so the run can be looked
# at even where the artifacts cannot be downloaded
thumb() { local f="$out/$1.png" t="$out/$1-small.jpg"; [ -s "$f" ] || return 0
  if command -v sips >/dev/null; then sips -Z 520 -s format jpeg -s formatOptions 60 "$f" --out "$t" >/dev/null 2>&1; else ffmpeg -loglevel error -y -i "$f" -vf "scale=520:-2" -q:v 9 "$t" 2>/dev/null || convert "$f" -resize 520x520 -quality 60 "$t" 2>/dev/null; fi
  [ -s "$t" ] && { echo "SHOT-JPEG-BEGIN $1"; base64 < "$t" | tr -d '\n' | fold -w 4000; echo; echo "SHOT-JPEG-END $1"; }; }
# a screenshot every few seconds, named by the time; each step is matched to the first picture taken 1.5 s after it
mkdir -p "$out/t"; deadline=$((SECONDS + 480)); lines=''
while [ $SECONDS -lt $deadline ]; do
  shot "t/$(python3 -c 'import time; print(int(time.time() * 1000))')"
  if [ $((SECONDS % 12)) -lt 4 ]; then
    lines=$(read_log | grep -o 'SIMBA-SMOKE.*')
    printf '%s\n' "$lines" | grep -q 'SIMBA-SMOKE DONE' && break
    if [ $((SECONDS % 30)) -lt 4 ]; then echo "heartbeat ${SECONDS}s: $(printf '%s\n' "$lines" | grep -c SIMBA-SMOKE) lines; $(alive)"; fi
  fi
  sleep 3
done
sleep 2; lines=$(read_log | grep -o 'SIMBA-SMOKE.*')
printf '%s\n' "$lines" | grep 'SIMBA-SMOKE SHOT' | while read -r _ _ n name at; do
  ts=${at#@}; pick=$(ls "$out/t" | sed 's/\.png$//' | sort -n | awk -v t="$ts" '$1 >= t + 1500 {print; exit}')
  [ -n "$pick" ] && cp "$out/t/$pick.png" "$out/$n-$name.png" && thumb "$n-$name"
done
rm -rf "$out/t"   # only the matched screenshots are kept
read_log > "$out/full.log" 2>/dev/null
printf '%s\n' "$lines" | tee "$out/result.txt"
if ! grep -q 'SIMBA-SMOKE DONE' "$out/result.txt"; then
  echo "::error::the phone check did not finish (see the screenshots)"; shot timeout; thumb timeout
  if [ "$kind" = android ]; then echo "$(alive)"; adb kill-server; adb start-server; adb devices; timeout 20 adb logcat -d -t 120 2>/dev/null | grep -iE "simba|chromium|capacitor|crash|fatal|anr" | tail -40; echo "--- emulator log"; tail -80 /tmp/emulator.log 2>/dev/null; echo "--- kernel"; sudo dmesg 2>/dev/null | tail -15; fi
  exit 1
fi
if grep -q 'SIMBA-SMOKE FAIL' "$out/result.txt"; then echo "::error::$(grep 'SIMBA-SMOKE FAIL' "$out/result.txt" | head -3 | tr '\n' ' ')"; exit 1; fi
echo "phone check: all passed"
