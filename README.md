# Favicon Maker

Make a favicon from letters, an emoji or your logo, and download every file a modern site needs in one ZIP. Drawn on canvas in your browser; nothing is uploaded.

**Live demo:** https://itsmefaijas.github.io/favicon-maker/

## What you get

| File | Use |
|---|---|
| `favicon.ico` | 16, 32 and 48 px in one file (PNG inside ICO) |
| `favicon.svg` | Sharp at any size (text and emoji icons) |
| `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png` | Browser tabs |
| `apple-touch-icon.png` | 180 px for iPhone home screens |
| `android-chrome-192x192.png`, `android-chrome-512x512.png` | Android and PWA |
| `site.webmanifest` | App name, icons and colours |
| `head-tags.html` | The `<link>` tags to paste in your page |

## Features

- Letters (up to 4) or emoji, or upload a logo
- Rounded, circle or square; background colour or transparent; text colour, size and weight
- Live preview of every size and a browser-tab mock-up
- ICO and ZIP files are written by small built-in encoders, checked in tests with Pillow and Python's `zipfile`

## Run locally

Open `index.html`. Tests: `node --test` (Python checks run if `python3`/Pillow are installed).

## License

MIT © Faijas Thacharakkal
