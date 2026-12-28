# Digital Jon Radio

A mobile-friendly static music promo site for Jon F. Ellis, with a user-started, unmuted-by-default mini player, audio-reactive visualizations, sequential or shuffled looping MP3 previews, playback volume controls, a mute switch, an inactivity-triggered flying saucer, a mailto-based advertising inquiry form, and a freebie subscription link.

## Run locally

Requires Node.js 18 or newer. No packages need to be installed.

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000). Set `PORT` to use a different port.

## Customize

- Add or remove MP3s under `public/audio/`; the app refreshes the generated track manifest on each load and sorts the playlist by filename.
- Add images under `public/images/`; the radio-screen slideshow refreshes its image list on each app load and shows every browser-supported image once in a random order before reshuffling, advancing every 13 seconds. The TIFF photo has a JPEG slideshow copy for browser support. The radio screen links to https://itgurujon.com.
- The mute switch saves its setting in a one-year cookie for the current browser. Cookies do not sync settings across devices. The larger player includes a volume slider, next-track and shuffle controls, track metadata, and a cycling visualizer with five display modes.
- The GitHub Pages workflow regenerates `public/audio/manifest.json` on each deployment. For other static hosts, run `node scripts/generate-audio-manifest.mjs` before publishing.
- The GitHub Pages workflow regenerates `public/images/manifest.json` on each deployment. The local server refreshes the image list on every request; other static hosts should run `node scripts/generate-image-manifest.mjs` before publishing.
- Add official store or streaming destinations in the Buy Links section in `index.html`.
- Replace the sponsor placeholder in `index.html` with an ad, partner, or sponsor content.
- The brand logo is at `public/images/digital-jon-logo.png`; the teal and gold accents are CSS custom properties in `styles.css`.

The site is static and can also be hosted by any static-file host. `server.mjs` provides a small Node.js server for local preview and serves a fresh audio manifest on each request.

## GitHub Pages

The GitHub Actions workflow deploys the repository root to Pages whenever changes are pushed to `main`. Relative asset paths keep the site and previews working at the repository Pages URL.
