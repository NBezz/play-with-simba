#!/usr/bin/env bash
# Checks a finished Android file against the project, not against the build's own settings:
#   package     = appId in mobile/capacitor.config.json (and applicationId in mobile/android/app/build.gradle)
#   versionCode = APP_VERSION in src/app.js (the game's version)
#   targetSdk   = targetSdkVersion in mobile/android/variables.gradle; minSdk likewise
#   plugins     = every @capacitor plugin in mobile/package.json is registered in the app
#   smoke.js    = absent from the file people install (plain), present only in the phone-check copy (smoke)
#   signature   = apk: verifies with apksigner; aab: carries no signature at all (technical check only, never uploaded)
# Usage: scripts/android-verify.sh apk <file.apk> plain|smoke
#        scripts/android-verify.sh aab <file.aab> plain
# Needs ANDROID_HOME (aapt2, apksigner) and, for aab, bundletool (installed on GitHub's Ubuntu runners).
set -euo pipefail
kind=$1; file=$2; mode=$3
root=$(cd "$(dirname "$0")/.." && pwd)
fail() { echo "::error title=android-verify ($kind)::$*"; exit 1; }
[ -s "$file" ] || fail "no file: $file"

exp_pkg=$(node -p "require('$root/mobile/capacitor.config.json').appId")
gradle_pkg=$(grep -oE 'applicationId "[^"]+"' "$root/mobile/android/app/build.gradle" | cut -d'"' -f2)
[ "$exp_pkg" = "$gradle_pkg" ] || fail "capacitor.config.json appId $exp_pkg differs from build.gradle applicationId $gradle_pkg"
exp_vc=$(grep -oE "APP_VERSION = '[0-9]+'" "$root/src/app.js" | grep -oE '[0-9]+')
exp_tsdk=$(grep -oE 'targetSdkVersion *= *[0-9]+' "$root/mobile/android/variables.gradle" | grep -oE '[0-9]+$')
exp_msdk=$(grep -oE 'minSdkVersion *= *[0-9]+' "$root/mobile/android/variables.gradle" | grep -oE '[0-9]+$')
[ -n "$exp_vc" ] && [ -n "$exp_tsdk" ] && [ -n "$exp_msdk" ] || fail "could not read the expected values from the project"

bt=$(ls "$ANDROID_HOME/build-tools" | sort -V | tail -1); BT="$ANDROID_HOME/build-tools/$bt"
if [ "$kind" = apk ]; then
  badging=$("$BT/aapt2" dump badging "$file")
  pkg=$(sed -nE "s/^package: name='([^']+)'.*/\1/p" <<<"$badging")
  vc=$(sed -nE "s/^package: .*versionCode='([0-9]+)'.*/\1/p" <<<"$badging")
  vn=$(sed -nE "s/^package: .*versionName='([^']*)'.*/\1/p" <<<"$badging")
  tsdk=$(sed -nE "s/^targetSdkVersion:'([0-9]+)'.*/\1/p" <<<"$badging")
  msdk=$(sed -nE "s/^(minSdkVersion|sdkVersion):'([0-9]+)'.*/\2/p" <<<"$badging" | head -1)
  assets=assets/public
  "$BT/apksigner" verify --print-certs "$file" | sed -n '1,3p' || fail "apksigner refused the apk"
elif [ "$kind" = aab ]; then
  if command -v bundletool >/dev/null; then BTOOL=(bundletool); else BTOOL=(java -jar "${BUNDLETOOL_JAR:?no bundletool}"); fi
  x() { "${BTOOL[@]}" dump manifest --bundle "$file" --xpath "$1" | tr -d '\r\n '; }
  pkg=$(x /manifest/@package); vc=$(x /manifest/@android:versionCode); vn=$(x /manifest/@android:versionName)
  tsdk=$(x /manifest/uses-sdk/@android:targetSdkVersion); msdk=$(x /manifest/uses-sdk/@android:minSdkVersion)
  assets=base/assets/public
  sigs=$(unzip -Z1 "$file" | grep -E '^META-INF/.*\.(RSA|DSA|EC|SF)$' || true)
  [ -z "$sigs" ] || fail "the release bundle is signed ($sigs); this workflow must only make an unsigned one"
  echo "signature: none (unsigned, for the technical check only)"
else fail "kind must be apk or aab"; fi

echo "package=$pkg versionCode=$vc versionName=$vn minSdk=$msdk targetSdk=$tsdk (build-tools $bt)"
[ "$pkg" = "$exp_pkg" ] || fail "package $pkg, expected $exp_pkg"
[ "$vc" = "$exp_vc" ] || fail "versionCode $vc, expected $exp_vc (APP_VERSION in src/app.js)"
[ "$tsdk" = "$exp_tsdk" ] || fail "targetSdk $tsdk, expected $exp_tsdk (variables.gradle)"
[ "$msdk" = "$exp_msdk" ] || fail "minSdk $msdk, expected $exp_msdk (variables.gradle)"

# the game's pages are inside, and the plugins the project lists are registered
unzip -Z1 "$file" | grep -qx "$assets/ru-play-with-simba.html" || fail "the game's pages are missing from $assets"
want=$(node -p "Object.keys(require('$root/mobile/package.json').dependencies).filter(p => !/^@capacitor\/(core|android|ios|cli)$/.test(p)).sort().join(' ')")
have=$(unzip -p "$file" "${assets%/public}/capacitor.plugins.json" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).map(p=>p.pkg).sort().join(' ')))")
[ "$want" = "$have" ] || fail "plugins in the app: [$have], in mobile/package.json: [$want]"
echo "plugins: $have"

# smoke.js: the file itself and the <script> that loads it
n_file=$(unzip -Z1 "$file" | grep -c "^$assets/smoke\.js$" || true)
n_tag=$(unzip -p "$file" "$assets/*.html" | grep -c 'src="/smoke\.js"' || true)
if [ "$mode" = plain ]; then
  [ "$n_file" = 0 ] && [ "$n_tag" = 0 ] || fail "smoke.js is inside the $kind people would install (file: $n_file, script tags: $n_tag)"
  echo "smoke.js: absent"
elif [ "$mode" = smoke ]; then
  [ "$n_file" = 1 ] && [ "$n_tag" -ge 4 ] || fail "the phone-check copy lacks smoke.js (file: $n_file, script tags: $n_tag)"
  echo "smoke.js: present (phone-check copy only)"
else fail "mode must be plain or smoke"; fi
echo "android-verify: $kind ok"
