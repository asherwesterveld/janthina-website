# Janthina Website & Custom Cast Receiver

Static site for **Janthina** (`janthina.app`) and its Google Cast Web Receiver SDK v3 app (`cast/`).

## Features
- **Landing page** (`index.html`)
- **Custom Cast Web Receiver** (`cast/`):
  - Janthina snail branding + dynamic blurred album-art backdrop
  - Crisp album art, title / artist / album, and live progress bar
  - Touch controls for Nest Hub / touch displays (Previous/Play-Pause/Next for music; `-10s`/Play-Pause/`+30s` for podcasts & audiobooks)
  - YouTube Music–style **Up Next** artwork strip
  - **Optional live synced lyrics panel** driven by the sender over `urn:x-cast:app.janthina.cast`
  - Favorite badge (music) and playback speed badge (spoken word)

## Deploy to GitHub Pages

1. Create a new public GitHub repository named `janthina-website`.
2. Push this local repository:
   ```bash
   cd /home/asher/janthina-website
   git remote add origin git@github.com:<your-username>/janthina-website.git
   git push -u origin main
   ```
3. In GitHub → **Settings → Pages**:
   - Source: **Deploy from a branch**
   - Branch: `main`, folder: `/ (root)`
   - Optional: add custom domain `janthina.app` (creates a `CNAME` file).

Your Cast receiver URL will be:
- `https://<your-username>.github.io/janthina-website/cast/` (default GitHub Pages URL), or
- `https://janthina.app/cast/` (with custom domain).

## Register in Google Cast Developer Console

1. Open App ID **`750848E1`** in the [Google Cast SDK Developer Console](https://cast.google.com/publish/).
2. Change **Receiver Type** from *Styled Media Receiver* to **Custom Receiver**.
3. Set **Receiver Application URL** to your GitHub Pages `cast/` URL (HTTPS required).
4. Save and wait a few minutes for propagation (or reboot your Cast device / clear Google Play Services cache).
