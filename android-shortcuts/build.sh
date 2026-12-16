#!/bin/bash
set -euo pipefail

source_dir="$(cd "$(dirname "$0")" && pwd)"
sdk_dir="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
build_tools="$sdk_dir/build-tools/35.0.0"
android_jar="$sdk_dir/platforms/android-35/android.jar"
output_apk="${1:?Provide an absolute path for the APK}"
: "${MASAR_SIGNING_KEYSTORE:?Set the path to the signing keystore}"
: "${MASAR_SIGNING_PASSWORD_FILE:?Set the path to the keystore password file}"
build_dir="$(mktemp -d)"
trap 'rm -rf "${build_dir:?}"' EXIT
mkdir "$build_dir/generated" "$build_dir/classes"

"$build_tools/aapt2" compile --dir "$source_dir/res" -o "$build_dir/resources.zip"
"$build_tools/aapt2" link -I "$android_jar" --manifest "$source_dir/AndroidManifest.xml" \
    --min-sdk-version 26 --target-sdk-version 34 --version-code 1 --version-name 1.0.0 \
    --java "$build_dir/generated" -o "$build_dir/resources.apk" "$build_dir/resources.zip"
javac --release 8 -classpath "$android_jar" -d "$build_dir/classes" \
    "$build_dir/generated/org/masartech/shortcuts/R.java" "$source_dir"/src/org/masartech/shortcuts/*.java
jar cf "$build_dir/classes.jar" -C "$build_dir/classes" .
"$build_tools/d8" --min-api 26 --lib "$android_jar" --output "$build_dir" "$build_dir/classes.jar"
(cd "$build_dir" && zip -q resources.apk classes.dex)
"$build_tools/zipalign" -f 4 "$build_dir/resources.apk" "$build_dir/aligned.apk"
"$build_tools/apksigner" sign --ks "$MASAR_SIGNING_KEYSTORE" --ks-key-alias masar-shortcuts \
    --ks-pass "file:$MASAR_SIGNING_PASSWORD_FILE" --out "$output_apk" "$build_dir/aligned.apk"
"$build_tools/apksigner" verify --verbose "$output_apk"
