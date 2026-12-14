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
  ios_pkg=com.tsamerethashivyon.simba
  xcrun simctl install "$dev" "$app" || exit 1
  ios_data=$(xcrun simctl get_app_container "$dev" "$ios_pkg" data) || exit 1
  ios_prefs="$ios_data/Library/Preferences/$ios_pkg.plist"
  # Pass the path through NSArgumentDomain for this launch only. Keep the file in the
  # Simulator app's own data container, never in the signed bundle or in stored defaults.
  ios_run=$(python3 -c 'import secrets; print(secrets.token_hex(8))') || exit 1
  ios_ack="$ios_data/tmp/smoke-ack-$ios_run.txt"
  mkdir -p "$ios_data/tmp" && printf 'pending\n' > "$ios_ack" || exit 1
  trap 'rm -f "$ios_ack" "$ios_ack.new"' EXIT
  sleep 15   # the home screen may still be starting after the boot is reported
  launched=0
  for try in 1 2 3 4 5; do
    if xcrun simctl launch --terminate-running-process --stdout="$log" --stderr="$log" "$dev" "$ios_pkg" \
      -CapacitorStorage.smoke-ack-file "$ios_ack"; then launched=1; break; fi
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
  [ "$launched" = 1 ] || { echo "::error::the iPhone app did not launch"; exit 1; }
  shot() { xcrun simctl io "$dev" screenshot "$out/$1.png" >/dev/null 2>&1; }
  # the app's console lines go to the simulator's system log (and, in some versions, to the app's own output)
  # the check's lines, from the app's own settings (Capacitor keeps them as "CapacitorStorage.<key>")
  # (the app's settings file inside its own data folder on the simulator)
  read_log() {
    python3 - "$ios_prefs" <<'PY' 2>/dev/null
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
  # A successful exec-out can still return a partial frame. Capture ONCE inside
  # the emulator. If the transport drops bytes, pull the same frame again.
  raw_frame() {
    local dest=$1 remote attempt ok=1
    remote=$(timeout 4 adb shell mktemp /data/local/tmp/simba-frame.XXXXXXXX | tr -d '\r') || return 1
    [[ "$remote" =~ ^/data/local/tmp/simba-frame\.[a-zA-Z0-9]{8}$ ]] || return 1
    if timeout 8 adb shell "screencap > $remote"; then
      for attempt in 1 2 3; do
        rm -f "$dest.part"
        if timeout 5 adb pull "$remote" "$dest.part" >/dev/null 2>&1 && python3 - "$dest.part" <<'PY'
import os, struct, sys
path = sys.argv[1]
with open(path, 'rb') as f:
    header = f.read(12)
if len(header) != 12: sys.exit(1)
w, h, fmt = struct.unpack('<III', header)
size = os.path.getsize(path)
if not (w and h and fmt == 1 and size - 4*w*h in (12, 16)):
    sys.exit(f'bad RGBA frame: {w}x{h}, format {fmt}, {size} bytes')
PY
        then
          mv -f "$dest.part" "$dest" && ok=0
          break
        fi
        echo "incomplete transfer of ${dest##*/}, attempt $attempt/3" >&2
      done
    fi
    timeout 3 adb shell rm -f "$remote" >/dev/null 2>&1 || true
    rm -f "$dest.part"
    return "$ok"
  }
  adb shell am start -n $PKG/.MainActivity
  # the launch screen, for comparison (it shows for 2.5 s)
  sleep 1.5
  raw_frame "$raw/launch.raw" || { echo "::error::incomplete Android launch frame"; exit 1; }
  sleep 3; echo "started: $(alive)"
fi
# a small copy of each screenshot also goes into the log as text (between SHOT-JPEG lines), so the run can be looked
# at even where the artifacts cannot be downloaded
thumb() { local f="$out/$1.png" t="$out/$1-small.jpg"; [ -s "$f" ] || return 0
  if command -v sips >/dev/null; then sips -Z 520 -s format jpeg -s formatOptions 60 "$f" --out "$t" >/dev/null 2>&1; else ffmpeg -loglevel error -y -i "$f" -vf "scale=520:-2" -q:v 9 "$t" 2>/dev/null || convert "$f" -resize 520x520 -quality 60 "$t" 2>/dev/null; fi
  [ -s "$t" ] && { echo "SHOT-JPEG-BEGIN $1"; base64 < "$t" | tr -d '\n' | fold -w 4000; echo; echo "SHOT-JPEG-END $1"; }; }
if [ "$kind" = ios ]; then
  # One SHOT -> two consistent captures -> one exact ACK -> HELD. The simulator's
  # wall clock is irrelevant. Never accept a previous run, an old screen or a late frame.
  if ! python3 -u - "$dev" "$out" "$ios_prefs" "$ios_ack" "$ios_run" <<'PY'
import collections, os, plistlib, re, secrets, struct, subprocess, sys, time
from pathlib import Path
dev, output, prefs, reply, run = sys.argv[1:]
out, ack = Path(output), Path(reply)
expected = 'home game stockfish daily lesson city arcade stars'.split()
steps = [f'{n} {name}' for n, name in enumerate(expected, 1)]
events = [f'{action} {step}' for step in steps for action in ('SHOT', 'HELD')]
samples = {}
candidate, bmp = out / 'candidate.png', out / 'sample.bmp'

def read():
    try:
        value = plistlib.loads(Path(prefs).read_bytes()).get('CapacitorStorage.smoke-log', '')
    except (OSError, ValueError, plistlib.InvalidFileException):
        return []
    return [s[12:].rsplit(' @', 1)[0] for s in value.split(' ;; ') if s.startswith('SIMBA-SMOKE ')]

web_frames = os.getenv('SIMBA_WEBVIEW_FRAMES') == '1'
print('Capturing', 'the game in WKWebView' if web_frames else 'the simulator screen')
def frame(step, deadline):
    started = time.monotonic()
    candidate.unlink(missing_ok=True)
    if web_frames:
        # A fresh challenge per capture, including the second stability sample.
        token = secrets.token_hex(8)
        request = Path(str(ack) + '.request')
        result = Path(str(ack) + '.' + token + '.png')
        tmp = Path(str(request) + '.new')
        tmp.write_text(f'{token} {step}')
        tmp.replace(request)
        limit = min(deadline, time.monotonic() + 25)
        while not result.exists() and time.monotonic() < limit:
            time.sleep(.18)
        if not result.exists(): raise ValueError('no matching WKWebView frame for ' + step)
        candidate.write_bytes(result.read_bytes())
        result.unlink()
    else:
        subprocess.run(['xcrun', 'simctl', 'io', dev, 'screenshot', str(candidate)],
                       check=True, timeout=45, capture_output=True)
    captured = time.monotonic()
    with candidate.open('rb') as f: header = f.read(24)
    if not header.startswith(b'\x89PNG\r\n\x1a\n') or len(header) != 24: raise ValueError('invalid PNG')
    w, h = struct.unpack_from('>II', header, 16)
    if w < 640 or h <= w: raise ValueError(f'not a full iPhone screen ({w}x{h})')
    # sips is built into macOS. Compare the decoded picture, not PNG metadata or the status bar clock.
    bmp.unlink(missing_ok=True)
    subprocess.run(['sips', '-Z', '400', '-s', 'format', 'bmp', str(candidate), '--out', str(bmp)],
                   check=True, timeout=20, capture_output=True)
    data = bmp.read_bytes()
    offset = struct.unpack_from('<I', data, 10)[0]
    width, height, planes, bits, compression = struct.unpack_from('<iiHHI', data, 18)
    height = abs(height)
    if data[:2] != b'BM' or width < 100 or height != 400 or bits not in (24, 32) or compression not in (0, 3):
        raise ValueError(f'unexpected sips BMP {width}x{height}, {bits} bpp, compression {compression}')
    stride = ((width * bits + 31) // 32) * 4
    if len(data) < offset + height * stride: raise ValueError('truncated sample')
    pixels = [tuple(data[i:i+3]) for y in range(32, 368, 2)
              for i in range(offset + y*stride, offset + y*stride + width*(bits//8), bits//4)]
    colours = collections.Counter((r >> 4, g >> 4, b >> 4) for r, g, b in pixels)
    if len(colours) < 12 or max(colours.values()) > .92 * len(pixels): raise ValueError('blank screen')
    print(f'{step}: capture {captured-started:.2f}s, decode {time.monotonic()-captured:.2f}s')
    return (w, h), pixels

def changed(a, b):
    if a[0] != b[0] or len(a[1]) != len(b[1]): raise ValueError('screen dimensions changed')
    return sum(abs(r-u) + abs(g-v) + abs(b-w) > 30
               for (r, g, b), (u, v, w) in zip(a[1], b[1])) / len(a[1])

def capture(step, active):
    end, prev, reason = time.monotonic() + 100, None, 'waiting for the display'
    attempts = valid = 0
    recent = collections.deque(maxlen=2)
    previous = out / 'previous.png'
    previous.unlink(missing_ok=True)
    while time.monotonic() < end:
        attempts += 1
        time.sleep(.8)
        try:
            sample = frame(step, end)
            for earlier, other in samples.items():
                if changed(sample, other) < .005: raise ValueError('same as ' + earlier)
            valid += 1
            delta = None if prev is None else changed(sample, prev)
            reason = 'waiting for second capture' if delta is None else f'{delta:.2%} changed'
            print(f'{step}: {valid}/{attempts} usable, {reason}')
            recent.append(candidate.read_bytes())
            if time.monotonic() >= end:
                reason = 'frame arrived after the deadline'
                break
            if delta is None or delta > .02:
                prev = sample
                continue
        except (ValueError, OSError, struct.error, subprocess.SubprocessError) as e:
            prev, reason = None, str(e)
            print(f'{step}: attempt {attempts} reset: {reason}')
            continue
        # Re-read the page state after both captures. Never acknowledge a released step.
        current = read()
        if not current:
            reason = 'waiting for app log'
            continue
        last = [s for s in current if s.startswith(('SHOT ', 'HELD ', 'DONE ', 'FAIL '))]
        if not last or last[-1] != active or 'IOS-RUN ' + run not in current:
            raise RuntimeError(f'{step} no longer held')
        candidate.replace(out / (step.replace(' ', '-') + '.png'))
        samples[step] = sample
        temp = Path(str(ack) + '.new')
        temp.write_text(f'{run} {step}\n')
        temp.replace(ack)
        print(f'screenshot {step} {sample[0]} drawn and settled, ACK sent')
        return
    # Preserve diagnostic captures on timeout, never use them for an ACK.
    if recent: candidate.write_bytes(recent[-1])
    if len(recent) == 2: previous.write_bytes(recent[-2])
    raise RuntimeError(f'screenshot {step}: {reason}, {valid}/{attempts} usable')

def check():
    deadline, beat = time.monotonic() + 1200, time.monotonic() + 30
    while time.monotonic() < deadline:
        log = read()
        if time.monotonic() >= beat:
            print(f'heartbeat: {len(log)} lines, {len(samples)}/8 captured')
            beat = time.monotonic() + 30
        if any(line.startswith('FAIL ') for line in log):
            raise RuntimeError(next(x for x in log if x.startswith('FAIL ')))
        if 'IOS-RUN ' + run in log:
            seen = [s for s in log if s.startswith(('SHOT ', 'HELD '))]
            if seen != events[:len(seen)] or len(seen) not in (2*len(samples)-1, 2*len(samples), 2*len(samples)+1):
                raise RuntimeError(f'out-of-order or released screenshot after {len(samples)} ACKs: {seen}')
            done = next((s for s in log if s.startswith('DONE ')), None)
            if done:
                passes = [s for s in log if s.startswith('PASS ')]
                if (len(passes) < 41 or done != f'DONE {len(passes)}/{len(passes)}' or
                        any(passes.count(f'PASS screenshot {s} taken while held') != 1 for s in steps)):
                    raise RuntimeError('missing iPhone check or capture confirmation: ' + done)
                if seen != events or len(samples) != 8 or not re.fullmatch(r'DONE ([1-9]\d*)/\1', done):
                    raise RuntimeError(f'{done} with {len(samples)}/8 captures and {len(seen)}/16 SHOT/HELD events')
                return
            if len(seen) == 2*len(samples) + 1:
                step = steps[len(samples)]
                if f'PASS the {step.split()[1]} screen is ready' not in log:
                    raise RuntimeError(f'{step} did not reach its expected state')
                capture(step, seen[-1])
        elif any('missing iOS smoke-ack-file' in s for s in log):
            raise RuntimeError('missing iOS smoke-ack-file launch argument')
        time.sleep(.4)
    raise RuntimeError(f'iOS timeout, {len(samples)}/8 captured')

try: check()
except RuntimeError as e:
    print('::error::' + str(e))
    sys.exit(1)
finally: bmp.unlink(missing_ok=True)
PY
  then
    read_log | tee "$out/full.log" "$out/result.txt"
    if [ "${SIMBA_WEBVIEW_FRAMES:-0}" = 1 ]; then
      if [ -s "$out/previous.png" ]; then thumb previous; fi
      if [ -s "$out/candidate.png" ]; then thumb candidate; fi
      for file in "$out"/[0-9]-*.png; do [ -s "$file" ] && thumb "$(basename "$file" .png)"; done
    else
      shot timeout; thumb timeout
    fi
    exit 1
  fi
  lines=$(read_log | grep -o 'SIMBA-SMOKE.*')
  for f in "$out"/[0-9]-*.png; do [ -e "$f" ] && thumb "$(basename "$f" .png)"; done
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
      raw_frame "$raw/try-$k.raw" || { why='screencap failed'; sleep 1; continue; }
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
    elif [ "$taken" -gt 0 ] || [ "$SECONDS" -ge 12 ]; then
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
    # A fully static image can still be a corrupt frame. The welcome panel always
    # crosses the centre of this portrait screenshot. Detect missing texture strips.
    if n == '1-home':
        longest = streak = 0
        for y in range(int(.3*h), int(.72*h), 3):
            row = px[y*w*4:(y+1)*w*4]
            streak = streak + 3 if all(row[::4*8].count(row[0]) == len(row[::4*8]) and
                                      row[i::4*8].count(row[i]) == len(row[i::4*8]) for i in (1, 2)) else 0
            longest = max(longest, streak)
        print(f'welcome: largest single-colour band {longest/h:.1%}')
        if longest > .075*h: errs.append('home: missing rendering in the centre of the screen')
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
# Keep the aggregate and the eight page-to-host acknowledgements consistent on both platforms.
python3 - "$out/result.txt" <<'PYTOTAL' || exit 1
import re, sys
from pathlib import Path
events = [s.split(' @')[0] for s in Path(sys.argv[1]).read_text().splitlines()]
total = sum(s.startswith('SIMBA-SMOKE PASS ') for s in events)
if total < 41 or events[-1] != f'SIMBA-SMOKE DONE {total}/{total}':
    sys.exit('::error::incomplete phone checks or mismatched total')
for i, name in enumerate('home game stockfish daily lesson city arcade stars'.split(), 1):
    if events.count(f'SIMBA-SMOKE PASS screenshot {i} {name} taken while held') != 1:
        sys.exit(f'::error::missing capture acknowledgement for {name}')
PYTOTAL
echo "phone check: all passed"
