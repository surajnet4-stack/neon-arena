#!/usr/bin/env bash
# Build NEON ARENA.apk from the game sources. Run from anywhere.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GAME="$(cd "$HERE/.." && pwd)"
ROOT="$(cd "$GAME/.." && pwd)"

BT="$ROOT/.tools/sdk/build-tools/android-14"
AJ="$ROOT/.tools/sdk/platforms/android-35/android.jar"
JAVA_BIN="/c/Program Files/Java/jdk-17/bin"

if [ ! -f "$BT/aapt2.exe" ] || [ ! -f "$AJ" ]; then
  echo "Android SDK not found under .tools/sdk" >&2
  exit 1
fi
if [ ! -x "$JAVA_BIN/javac.exe" ]; then
  echo "JDK 17 not found at $JAVA_BIN" >&2
  exit 1
fi

# --- stage the web build into assets/www -------------------------------------
rm -rf "$HERE/assets" && mkdir -p "$HERE/assets/www/js"
cp "$GAME/index.html" "$HERE/assets/www/"
cp "$GAME"/js/*.js "$HERE/assets/www/js/"
cp "$GAME/icon-192.png" "$HERE/assets/www/" 2>/dev/null || true
cp "$GAME/icon.svg" "$HERE/assets/www/" 2>/dev/null || true
# no manifest/service worker inside the APK (file:// can't register one)
rm -f "$HERE/assets/www/manifest.webmanifest"
sed -i '/rel="manifest"/d' "$HERE/assets/www/index.html"

# --- compile + link resources ------------------------------------------------
cd "$HERE"
rm -rf build && mkdir -p build/gen build/classes build/dex build/flat res/drawable-nodpi
cp "$GAME/icon-512.png" res/drawable-nodpi/ic_launcher.png
"$BT/aapt2.exe" compile --dir res -o build/flat/
"$BT/aapt2.exe" link -o build/base.apk -I "$AJ" \
  --manifest AndroidManifest.xml --java build/gen -A assets \
  --min-sdk-version 24 --target-sdk-version 34 --version-code 6 --version-name 2.3 \
  $(find build/flat -name "*.flat")

# --- compile + dex the activity ----------------------------------------------
"$JAVA_BIN/javac.exe" --release 11 -nowarn -classpath "$AJ" -d build/classes \
  $(find src -name "*.java") build/gen/com/neonarena/game/R.java

"$JAVA_BIN/java.exe" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 \
  --release --lib "$AJ" --min-api 24 --output build/dex \
  $(find build/classes -name "*.class")

# --- package classes.dex into the apk ----------------------------------------
python - <<'PY'
import shutil, zipfile
shutil.copyfile("build/base.apk", "build/app.apk")
with zipfile.ZipFile("build/app.apk", "a", zipfile.ZIP_DEFLATED) as z:
    z.write("build/dex/classes.dex", "classes.dex")
PY

"$BT/zipalign.exe" -f -p 4 build/app.apk build/aligned.apk

# --- sign (stable key so updates install over the previous build) ------------
if [ ! -f neon-arena.jks ]; then
  "$JAVA_BIN/keytool.exe" -genkeypair -noprompt -keystore neon-arena.jks -alias neonarena \
    -keyalg RSA -keysize 2048 -validity 10000 -storepass neonarena -keypass neonarena \
    -dname "CN=NEON ARENA, OU=Game, O=NEON ARENA, L=Home, ST=Home, C=IN"
fi

"$JAVA_BIN/java.exe" -jar "$BT/lib/apksigner.jar" sign \
  --ks neon-arena.jks --ks-pass pass:neonarena --key-pass pass:neonarena \
  --out "$ROOT/NEON-ARENA.apk" build/aligned.apk
"$JAVA_BIN/java.exe" -jar "$BT/lib/apksigner.jar" verify "$ROOT/NEON-ARENA.apk"
echo "Built $ROOT/NEON-ARENA.apk"
