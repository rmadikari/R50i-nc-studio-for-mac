# R50i Studio

An unofficial macOS app for the Soundcore R50i NC earbuds.

> **Early version:** not yet fully tested on real hardware.

## Features
- Noise cancelling, transparency and normal modes, with strength levels
- Battery level
- EQ presets and saved custom curves
- Menu bar controls and Control + Option + 1/2/3 shortcuts
- Automatic modes per app
- Liquid Glass interface with a stylised 3D earbud model

## Build
Needs an Apple silicon Mac, macOS 26 or later, and Apple's command line tools (`xcode-select --install`).

```sh
sh build.sh
```

## Credits
The Bluetooth layer in `Bluetooth/` comes from [SoundcoreBridge](https://github.com/kallmewill/soundcorebridge), a fork of [mervin008/soundcorebridge](https://github.com/mervin008/soundcorebridge), under the MIT License (see `Bluetooth/LICENSE`).

## Disclaimer
Not affiliated with or endorsed by Anker or Soundcore. It uses a reverse engineered protocol. Use at your own risk.
