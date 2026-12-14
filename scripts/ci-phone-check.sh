#!/usr/bin/env bash
# Reads the phone check's lines (mobile/smoke/smoke.js) from the app's log while it runs in the iPhone simulator or
# the Android emulator, takes a screenshot at each SHOT, and fails on any FAIL or when DONE never comes.
# Android: the lines are polled often; a screenshot is taken as soon as a new SHOT appears, while the page holds that
# screen (it writes HELD only after this script answers through the app's files/smoke-ack). No clocks are compared.
# Then all eight screenshots must be full-size, not one colour, unlike the launch screen and unlike each other.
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
  PKG=com.tsamerethashivyon.simba
  shot() { timeout 30 adb exec-out screencap -p > "$out/$1.png"; }
  alive() { echo "emulator: $(pgrep -f qemu-system >/dev/null && echo running || echo GONE) devices: $(adb devices | tail -n +2 | tr '\n' ' ') app pid: $(timeout 10 adb shell pidof $PKG 2>/dev/null)"; }
  # the check's lines, from the app's own settings file (readable in a debug build)
  read_log() { timeout 20 adb shell run-as $PKG cat shared_prefs/CapacitorStorage.xml 2>/dev/null | grep -o '<string name="smoke-log">[^<]*' | sed 's/^<string name="smoke-log">//; s/ ;; /\n/g'; }
  # the answer to the page: the number of the last screenshot taken, in the app's own files
  answer() { timeout 20 adb shell "run-as $PKG sh -c 'mkdir -p files && echo $1 > files/smoke-ack'"; }
  raw="$out/raw"; mkdir -p "$raw"
  timeout 180 adb install -r "$app" >/dev/null || { echo "::error::the app did not install on the emulator"; exit 1; }; adb logcat -c
  timeout 20 adb shell run-as $PKG rm -f files/smoke-ack
  adb shell am start -n $PKG/.MainActivity
  # the launch screen, for comparison (it shows for 2.5 s)
  sleep 1.5; timeout 30 adb exec-out screencap > "$raw/launch.raw"
  sleep 3; echo "started: $(alive)"
fi
# a small copy of each screenshot also goes into the log as text (between SHOT-JPEG lines), so the run can be looked
# at even where the artifacts cannot be downloaded
thumb() { local f="$out/$1.png" t="$out/$1-small.jpg"; [ -s "$f" ] || return 0
  if command -v sips >/dev/null; then sips -Z 520 -s format jpeg -s formatOptions 60 "$f" --out "$t" >/dev/null 2>&1; else ffmpeg -loglevel error -y -i "$f" -vf "scale=520:-2" -q:v 9 "$t" 2>/dev/null || convert "$f" -resize 520x520 -quality 60 "$t" 2>/dev/null; fi
  [ -s "$t" ] && { echo "SHOT-JPEG-BEGIN $1"; base64 < "$t" | tr -d '\n' | fold -w 4000; echo; echo "SHOT-JPEG-END $1"; }; }
if [ "$kind" = ios ]; then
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
  printf '%s\n' "$lines" | grep 'SIMBA-SMOKE SHOT ' | while read -r _ _ n name at; do
    ts=${at#@}; pick=$(ls "$out/t" | sed 's/\.png$//' | sort -n | awk -v t="$ts" '$1 >= t + 1500 {print; exit}')
    [ -n "$pick" ] && cp "$out/t/$pick.png" "$out/$n-$name.png" && thumb "$n-$name"
  done
  rm -rf "$out/t"   # only the matched screenshots are kept
else
  # The emulator draws late: after a SHOT, 2 s for drawing, then a raw capture every second (up to 20 s, and only
  # while the page still holds the screen) until the middle of the frame (without the system bars) differs from the
  # launch screen and every earlier screenshot and has settled (almost the same as the capture a second before;
  # small looping animations are tolerated). Otherwise the step fails.
  frame_ok() {  # frame_ok <candidate> <the capture before it or -> <earlier frames...>; prints why not, exit 0 = ok
    python3 - "$@" <<'PY'
import struct, sys
def mid(path, step=4):
    d = open(path, 'rb').read(); w, h = struct.unpack('<II', d[:8]); px = d[len(d) - w * h * 4:]; out = []
    for y in range(int(h * .08), int(h * .92), step):
        r = px[y * w * 4:(y + 1) * w * 4]; out += zip(r[0::4 * step], r[1::4 * step], r[2::4 * step])
    return out
def changed(a, b): return 1.0 if len(a) != len(b) else sum(1 for p, q in zip(a, b) if abs(p[0] - q[0]) + abs(p[1] - q[1]) + abs(p[2] - q[2]) > 30) / len(a)
cand, before, earlier = sys.argv[1], sys.argv[2], sys.argv[3:]
c = mid(cand)
for e in earlier:
    d = changed(c, mid(e))
    if d < .005: print(f'still the same as {e.rsplit("/", 1)[-1]} ({d:.2%} changed)'); sys.exit(1)
if before == '-': print('first capture, waiting for it to settle'); sys.exit(1)
d = changed(c, mid(before))
if d > .02: print(f'still changing ({d:.1%} since the last capture)'); sys.exit(1)
print(f'drawn and settled ({d:.2%} since the last capture)')
PY
  }
  capture() {  # capture <n> <name>: the settled screenshot of step n while the page holds it
    local n=$1 name=$2 prev=- k why="" t0 earlier=("$raw/launch.raw")
    for f in "$raw"/[0-9]*-*.raw; do [ -e "$f" ] && earlier+=("$f"); done
    sleep 2; t0=$SECONDS
    for k in $(seq 1 21); do
      if read_log | grep -q "SIMBA-SMOKE HELD $n "; then bad="$bad $n-$name released before it was drawn and settled ($why);"; return; fi
      timeout 30 adb exec-out screencap > "$raw/try-$k.raw" || { why='screencap failed'; sleep 1; continue; }
      if why=$(frame_ok "$raw/try-$k.raw" "$prev" "${earlier[@]}"); then
        mv "$raw/try-$k.raw" "$raw/$n-$name.raw"; rm -f "$raw"/try-*.raw
        if read_log | grep -q "SIMBA-SMOKE HELD $n "; then bad="$bad $n-$name released while it was taken;"; fi
        echo "screenshot $n $name taken after $((SECONDS - t0 + 2)) s: $why"; return
      fi
      [ "$prev" = - ] || rm -f "$prev"; prev="$raw/try-$k.raw"
      [ $((SECONDS - t0)) -ge 20 ] && break
      sleep 1
    done
    [ "$prev" = - ] || mv "$prev" "$raw/$n-$name.raw"; rm -f "$raw"/try-*.raw   # kept only to show what was there
    bad="$bad $n-$name not drawn and settled within 20 s ($why);"; echo "::error::screenshot $n $name: not drawn and settled within 20 s ($why)"
  }
  # Android: poll the page's lines often; a new SHOT is taken at once, while the page still holds it (no HELD yet)
  # Keep the last complete observation on the runner even if the emulator disconnects.
  size=$(timeout 20 adb shell wm size | sed -n 's/^Physical size: //p' | tr -d '\r')
  deadline=$((SECONDS + 600)); taken=0; bad=''; beat=$SECONDS; lines=''; missing=0
  while [ $SECONDS -lt $deadline ]; do
    latest=$(read_log | grep -o 'SIMBA-SMOKE.*')
    if [ -n "$latest" ]; then
      lines="$latest"; missing=0
    elif [ "$taken" -gt 0 ]; then
      missing=$((missing + 1))
      if [ "$missing" -ge 5 ] && ! timeout 5 adb get-state 2>/dev/null | grep -qx device; then
        bad="$bad emulator disconnected after shot $taken;"
        echo "::error::$bad"; break
      fi
      sleep 1; continue
    fi
    last=$(printf '%s\n' "$lines" | grep -o 'SIMBA-SMOKE SHOT [0-9]* [^ ]*' | tail -1)
    if [ -n "$last" ]; then
      read -r _ _ n name <<<"$last"
      if [ "$n" -gt "$taken" ]; then
        [ "$n" = $((taken + 1)) ] || bad="$bad screenshots $((taken + 1))..$((n - 1)) never seen;"
        if printf '%s\n' "$lines" | grep -q "SIMBA-SMOKE HELD $n "; then bad="$bad $n-$name released before it was taken;"
        else
          capture "$n" "$name"
        fi
        taken=$n; answer "$n"
      fi
    fi
    printf '%s\n' "$lines" | grep -q 'SIMBA-SMOKE DONE' && break
    if [ $((SECONDS - beat)) -ge 30 ]; then beat=$SECONDS; echo "heartbeat ${SECONDS}s: $(printf '%s\n' "$lines" | grep -c SIMBA-SMOKE) lines; $(alive)"; fi
    sleep 0.6
  done
  sleep 2; latest=$(read_log | grep -o 'SIMBA-SMOKE.*')
  if [ -n "$latest" ]; then lines="$latest"; fi
  # the screenshots: full PNGs from the raw captures, then the checks on them
  shots=$(printf '%s\n' "$lines" | grep -o 'SIMBA-SMOKE SHOT [0-9]* [^ ]*' | awk '{print $3 "-" $4}' | sort -u -n | tr '\n' ' ')
  if ! python3 - "$raw" "$out" "$size" "$shots" <<'PY'
import os, struct, sys, zlib, itertools, collections
raw, out, size, names = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split()
W, H = (int(x) for x in size.split('x'))
def load(path):
    d = open(path, 'rb').read(); w, h, fmt = struct.unpack('<III', d[:12]); head = len(d) - w * h * 4
    if head not in (12, 16) or fmt != 1: raise ValueError(f'{os.path.basename(path)}: not an RGBA screen ({w}x{h}, format {fmt}, {len(d)} bytes)')
    return w, h, d[head:]
def png(path, w, h, px):
    st = w * 4; rows = b''.join(b'\0' + px[y * st:(y + 1) * st] for y in range(h))
    ch = lambda t, b: struct.pack('>I', len(b)) + t + b + struct.pack('>I', zlib.crc32(t + b))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(rows, 6)) + ch(b'IEND', b''))
def sample(w, h, px, step=3):
    # without the status bar (its clock changes) and the navigation bar
    out = []
    for y in range(int(h * .06), int(h * .94), step):
        r = px[y * w * 4:(y + 1) * w * 4]; out += zip(r[0::4 * step], r[1::4 * step], r[2::4 * step])
    return out
def changed(a, b): return sum(1 for p, q in zip(a, b) if abs(p[0] - q[0]) + abs(p[1] - q[1]) + abs(p[2] - q[2]) > 30) / len(a)
errs, S = [], {}
if len(names) != 8: errs.append(f'{len(names)} SHOT steps instead of 8: {names}')
for n in names:
    f = os.path.join(raw, n + '.raw')
    if not os.path.exists(f): errs.append(f'{n}: no screenshot'); continue
    try: w, h, px = load(f)
    except ValueError as e: errs.append(str(e)); continue
    if (w, h) != (W, H): errs.append(f'{n}: {w}x{h}, the screen is {W}x{H}')
    png(os.path.join(out, n + '.png'), w, h, px)
    s = S[n] = sample(w, h, px); q = collections.Counter((r >> 4, g >> 4, b >> 4) for r, g, b in s)
    top = q.most_common(1)[0][1] / len(s)
    print(f'{n}.png {w}x{h}: {len(q)} colours, the commonest covers {top:.0%}')
    if top > .92 or len(q) < 12: errs.append(f'{n}: one colour ({len(q)} colours, {top:.0%} the same)')
launch = os.path.join(raw, 'launch.raw')
if os.path.exists(launch):
    try:
        L = sample(*load(launch))
        for n, s in S.items():
            d = changed(s, L); print(f'{n} against the launch screen: {d:.1%} changed')
            if d < .01: errs.append(f'{n}: the launch screen ({d:.2%} changed)')
    except ValueError as e: errs.append('launch screen: ' + str(e))
else: errs.append('no launch screen to compare with')
for a, b in itertools.combinations(S, 2):
    d = changed(S[a], S[b]); print(f'{a} / {b}: {d:.1%} changed')
    if d < .005: errs.append(f'{a} and {b} are the same screen ({d:.2%} changed)')
for e in errs: print('::error::screenshots: ' + e)
sys.exit(1 if errs else 0)
PY
  then bad="$bad the screenshots are not eight different full screens;"; fi
  rm -rf "$raw"   # the full-size PNGs are kept, the raw captures are not
  for f in "$out"/[0-9]-*.png; do [ -e "$f" ] && thumb "$(basename "$f" .png)"; done
fi
read_log > "$out/full.log" 2>/dev/null
printf '%s\n' "$lines" | tee "$out/result.txt"
if ! grep -q 'SIMBA-SMOKE DONE' "$out/result.txt"; then
  echo "::error::the phone check did not finish (see the screenshots)"; shot timeout; thumb timeout
  if [ "$kind" = android ]; then echo "$(alive)"; adb kill-server; adb start-server; adb devices; timeout 20 adb logcat -d -t 120 2>/dev/null | grep -iE "simba|chromium|capacitor|crash|fatal|anr" | tail -40; echo "--- emulator log"; tail -80 /tmp/emulator.log 2>/dev/null; echo "--- kernel"; sudo dmesg 2>/dev/null | tail -15; fi
  exit 1
fi
if [ "$kind" = android ] && [ -n "${bad:-}" ]; then echo "::error::screenshots:$bad"; exit 1; fi
if grep -q 'SIMBA-SMOKE FAIL' "$out/result.txt"; then echo "::error::$(grep 'SIMBA-SMOKE FAIL' "$out/result.txt" | head -3 | tr '\n' ' ')"; exit 1; fi
echo "phone check: all passed"
