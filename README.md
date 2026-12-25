# Janthina Website & Custom Cast Receiver

Static site for **[janthina.app](https://janthina.app)**, the Jellyfin plugin repository manifest, and the Google Cast Web Receiver SDK v3 app (`cast/`).

## Contents

- **`index.html`** — Landing page with `assets/janthina_snail.gif` hero, feature overview, and links to [janthina-app](https://github.com/asherwesterveld/janthina-app) and [janthina-plugin](https://github.com/asherwesterveld/janthina-plugin).
- **`plugin-manifest.json`** — Jellyfin plugin repository manifest (`https://janthina.app/plugin-manifest.json`) consumed by Jellyfin Dashboard → Plugins → Repositories.
- **`cast/`** — Custom Google Cast Web Receiver (App ID **`750848E1`**, namespace `urn:x-cast:app.janthina.cast`):
  - Dynamic blurred album-art backdrop + Janthina branding
  - Touch controls for Nest Hub / displays (music & spoken-word speed/seek controls)
  - Optional live synced lyrics panel
  - Up Next artwork strip

## Deployment

Deployed via **GitHub Pages** from `main` (`/ (root)`) with custom domain `janthina.app` (`CNAME`).
