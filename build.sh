#!/bin/sh
set -e
cd "$(dirname "$0")"
APP="R50i Studio.app"
mkdir -p "$APP/Contents/MacOS"
swiftc -O -swift-version 5 -parse-as-library -target arm64-apple-macos26.0 \
  *.swift Bluetooth/*.swift -o "$APP/Contents/MacOS/R50iStudio"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>R50iStudio</string>
<key>CFBundleIdentifier</key><string>local.r50istudio</string>
<key>CFBundleName</key><string>R50i Studio</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>LSMinimumSystemVersion</key><string>26.0</string>
<key>NSBluetoothAlwaysUsageDescription</key><string>R50i Studio reads and changes your earbud settings.</string>
</dict></plist>
PLIST
codesign --force --sign - "$APP"
echo "Built."
[ -n "$CI" ] || open "$APP"
