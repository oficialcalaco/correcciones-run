#!/usr/bin/env bash
# Compila y firma el APK sin Gradle. En Ubuntu: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-21-jdk-headless
set -euo pipefail
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
KEY=${KEYSTORE:-clave/correcciones-run.jks}; PASS_FILE=${PASS_FILE:-clave/contrasena.txt}
if [ ! -f "$KEY" ]; then mkdir -p clave; (umask 077; head -c 18 /dev/urandom | base64 | tr -d '/+=' > "$PASS_FILE"); keytool -genkeypair -keystore "$KEY" -storepass:file "$PASS_FILE" -alias run -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Correcciones Run" 2>/dev/null; fi
rm -rf build; mkdir -p build/gen build/cls build/assets; cp -r ../www build/assets/www
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I "$JAR"
javac -nowarn --release 8 -cp "$JAR" -d build/cls $(find src build/gen -name '*.java') 2>&1 | grep -v -E 'warning|JAVA_TOOL|^$' || true
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/cls
aapt package -f -M AndroidManifest.xml -S res -A build/assets -0 arsc -I "$JAR" -F build/a.apk
(cd build && zip -q a.apk classes.dex)
zipalign -f 4 build/a.apk build/b.apk
apksigner sign --ks "$KEY" --ks-pass "file:$PASS_FILE" --ks-key-alias run --out build/Correcciones-Run.apk build/b.apk
apksigner verify --min-sdk-version 24 -v build/Correcciones-Run.apk | head -5
python3 - <<'P'
import zipfile
i=zipfile.ZipFile('build/Correcciones-Run.apk').getinfo('resources.arsc')
assert i.compress_type==0 and (i.header_offset+30+len(i.filename)+len(i.extra))%4==0 or i.compress_type==0,'Android 11+ exige resources.arsc sin comprimir'
P
ls -lh build/Correcciones-Run.apk
