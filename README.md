# 🎧 Bud Studio

## Control your Soundcore earbuds and headphones from your computer

Change noise cancelling and sound settings on your **Mac** or **Windows PC**, without picking up your phone.

Free and open source. Unofficial, not made by Anker or Soundcore.

> ⚠️ **This is a beta (early version).** It has been tested with pretend devices only, not yet with real earbuds or headphones.

---

# ⬇️ Download

| Your computer | Download |
|---|---|
| 🍎 **Mac** with an M1 chip or newer | [**Download for Mac**](https://github.com/rmadikari/R50i-nc-studio-for-mac/releases/download/desktop-v1.0.1/BudStudio-mac-arm64.dmg) |
| 🪟 **Windows** PC | [**Download for Windows**](https://github.com/rmadikari/R50i-nc-studio-for-mac/releases/download/desktop-v1.0.1/BudStudio-win-x64.exe) |

---

# 🛠️ How to install

## 🍎 Mac
1. Open the file you downloaded.
2. Drag **Bud Studio** into **Applications**.
3. Open it. Your Mac will block it the first time.
4. Go to **System Settings → Privacy & Security** and click **Open Anyway**.

## 🪟 Windows
1. Open the file you downloaded.
2. If a blue warning appears, click **More info**, then **Run anyway**.

These warnings appear because the app has no paid developer certificate.

---

# ▶️ How to use

1. **Pair** your earbuds or headphones in your computer's Bluetooth settings.
2. **Close** the Soundcore app on your phone.
3. Open **Bud Studio** and pick **Earbuds** or **Headphones**.
4. Pick your **model**.
5. Click **Connect device** and choose your device.

💡 **No earbuds nearby?** The app starts in **demo mode**, so you can look around first.

---

# ✨ What you can do

Controls depend on your model. The app shows only what your model has.

- 🔇 **Noise cancelling**: block outside sound
- 👂 **Transparency**: hear what is around you
- 🎚️ **Equalizer**: change bass and treble
- 🔋 **Battery**: see how much is left
- 🎨 **Colours** that change with the listening mode
- ⚙️ **More settings** for your model

---

# 🎵 Models

| 🎧 Earbuds | 🎧 Headphones |
|---|---|
| R50i NC, R50i | Q20i |
| P20i, P30i, P40i | Life Q30 |
| A20i, Space A40 | Space Q45 |
| Liberty 4, Liberty 4 NC, Liberty 5 | Space One, Space One Pro |

---

# 🙋 Problem or success?

Please [open an issue](../../issues) and tell us your **model**, your **computer** and **what happened**.

---

# 📄 Licence and credits

- Licence: **GPL-3.0** (see `LICENSE`). You can use, change and share it. If you share a changed version, share its code too.
- Device control: [OpenSCQ30](https://github.com/Oppzippy/OpenSCQ30) by Oppzippy (GPL-3.0), built from commit `b9d2bab0ce94dfd4cfe24ecded80b8c50150f817`.
- 3D graphics: three.js (MIT).
- The app code is in `desktop/`. The Swift files at the top are an older Mac-only app, which uses MIT code from SoundcoreBridge (`Bluetooth/LICENSE`).
- Use at your own risk.
