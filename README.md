# Bud Studio

Unofficial Mac and Windows controls for Soundcore earbuds and headphones.

> **Beta:** builds are checked with simulated devices only. No model is marked as tested on real hardware yet.

## Download
Get the latest `.dmg` (Apple silicon Mac) or `.exe` (Windows) from [Releases](../../releases).

- **Mac:** after the first blocked launch, go to System Settings > Privacy & Security > Open Anyway.
- **Windows:** if SmartScreen appears, choose More info > Run anyway.

Pair your device in Bluetooth settings, close the Soundcore phone app, pick your model, then **Connect device**.

## Models (all untested on real hardware)
R50i NC, R50i, P20i, P30i, P40i, A20i, Liberty 4, Liberty 4 NC, Liberty 5, Space A40, Q20i, Life Q30, Space Q45, Space One, Space One Pro.

If one works (or fails) for you, please open an issue.

## Code
The app is in `desktop/`. The Swift files at the top level are the earlier Mac-only R50i NC app.

## Licence and credits
GPL-3.0 (see `LICENSE`). Device control is [OpenSCQ30](https://github.com/Oppzippy/OpenSCQ30) by Oppzippy, GPL-3.0, built from commit `b9d2bab0ce94dfd4cfe24ecded80b8c50150f817`. The earlier Swift app uses MIT code from SoundcoreBridge (`Bluetooth/LICENSE`). 3D rendering uses three.js (MIT).

Not affiliated with or endorsed by Anker or Soundcore. Use at your own risk.
