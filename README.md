# Neon Sunset

A Garmin Connect IQ watch face for the **Venu 2 Plus**, built in Monkey C.

<p align="center">
  <img src="screenshots/neon-sunset.png" alt="Neon Sunset watch face" width="320">
</p>

Big condensed time filled with a blue → purple → pink → orange gradient, a glowing date,
and colored line icons over a dark purple carbon-weave background.

## What it shows

| Row | Content |
| --- | --- |
| Date | Day of week, month and day (`SAT DEC 19`) with a purple glow |
| Time | 24-hour `HH:MM` in Anton, gradient fill, purple outline, soft drop shadow |
| Stats | Heart rate · current weather icon and temperature · battery level |
| Status | Bluetooth, alarm, do not disturb and notifications, shown only when active |

- **Heart rate** uses the live reading, or the latest sample from the daily history.
- **Weather** comes from Garmin Weather. The icon switches to its night version between 20:00 and 06:00.
- **Temperature** follows the watch's unit setting (°C or °F).
- **Battery** icon shows 0 to 3 bars depending on the charge.

## Project layout

```
manifest.xml                  App id, target device (venu2plus), API level
monkey.jungle                 Build configuration
source/
  WebGeekWatchFaceApp.mc      App entry point
  WebGeekWatchFaceView.mc     Draws the face
  NeonSunsetLayout.mc         Positions and resource lookups (generated)
resources/
  drawables/                  Background, time digits, date words, icons (generated PNGs)
  resource/fonts/             Outfit Bold bitmap font for the stats numbers (generated)
  strings/                    App name
tools/neon-sunset/
  gen.mjs                     Generates every asset above from the design values
  fonts/                      Anton and Outfit TTF sources + their licenses
screenshots/
```

### Why the assets are pre-rendered

Connect IQ can't draw gradient text, glows or shadows, and its fonts are one color only.
So everything that needs those effects is rendered ahead of time by `tools/neon-sunset/gen.mjs`
(SVG → PNG with [resvg](https://github.com/yisibl/resvg-js)):

- **Time:** one PNG per digit and for the colon, with gradient, outline and shadow baked in.
- **Date:** one PNG per weekday, month and day number (1–31), glow included. Only today's three are loaded.
- **Icons and weather:** 30px line icons in their final colors.
- **Stats numbers:** a BMFont bitmap font, tinted at runtime.

Images that use partial transparency are packed with `packingFormat="png"`. Without it the
resource compiler drops the alpha, and the glow, the shadow and the anti-aliased edges disappear.

## Building

### Prerequisites

- [Connect IQ SDK](https://developer.garmin.com/connect-iq/sdk/), installed with the SDK Manager,
  plus the **Venu 2 Plus** device
- A Connect IQ developer key ([how to create one](https://developer.garmin.com/connect-iq/connect-iq-basics/getting-started/#generateadeveloperkey))
- Optional: [Visual Studio Code](https://code.visualstudio.com/) with the **Monkey C** extension

### With VS Code

1. Open the folder in VS Code.
2. Run **Monkey C: Build for Device** and choose `venu2plus`, or press <kbd>F5</kbd> to run it in the simulator.

### From the command line

Set `SDK` to your SDK's `bin` folder, for example
`%APPDATA%\Garmin\ConnectIQ\Sdks\connectiq-sdk-win-<version>\bin` on Windows.

```sh
# Build
"$SDK/monkeyc" -d venu2plus -f monkey.jungle -o bin/NeonSunset.prg -y path/to/developer_key

# Run in the simulator
"$SDK/connectiq"                       # starts the simulator
"$SDK/monkeydo" bin/NeonSunset.prg venu2plus
```

On Windows, use `monkeyc.bat`, `connectiq.bat` and `monkeydo.bat`.

### Install on the watch

Build the `.prg`, connect the watch over USB and copy the file into `GARMIN/APPS`.
To publish on the Connect IQ Store, use **Monkey C: Export Project** to create an `.iq` package.

## Changing the design

Every generated file comes from `tools/neon-sunset/gen.mjs`. Colors, sizes and positions are
taken from the original design and written as constants at the top of each section.
To change something, edit the script and regenerate. Requires [Bun](https://bun.sh):

```sh
cd tools/neon-sunset
bun install
bun gen.mjs
```

This rewrites the PNGs in `resources/drawables/`, the font in `resources/resource/fonts/`,
`resources/drawables/date.xml`, `resources/drawables/weather.xml` and `source/NeonSunsetLayout.mc`.
Don't edit those files by hand. Then rebuild.

## Credits

- Fonts: [Anton](https://fonts.google.com/specimen/Anton) and [Outfit](https://fonts.google.com/specimen/Outfit),
  SIL Open Font License 1.1 (see `tools/neon-sunset/fonts/*-OFL.txt`)
- Weather icons: [Lucide](https://lucide.dev), ISC license
