# Call Sheet

A lightweight static web app for film and video shoots. Enter a shoot day, cast calls, and scenes to generate a clean, time-ordered call sheet that anyone can open on a phone via a shareable link—no sign-in, no server, and no build step required.

## What It Does

- **Editor (`index.html` without `#s=...`)**: Enter shoot date, location, and general call time; add, edit in place, and remove cast members and scenes. Drafts save automatically to `localStorage`.
- **Sheet View (`#s=...`)**: Displays a high-contrast call sheet with cast sorted by call time and scenes sorted by time.
- **Share Link**: Encodes the call sheet as URL-safe base64 JSON in the URL hash (`#s=...`), using `navigator.share` when available or copying to the clipboard.
- **Print**: Prints only the formatted call sheet while hiding all editor controls and buttons.

## How to Run and Test

### Run locally
ES modules require an HTTP server (opening `index.html` directly via `file://` will not work):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

### Run tests
Requires Node.js (uses the built-in `node:test` runner with zero dependencies):

```bash
npm test
```

## How to Deploy (GitHub Pages)

1. Push the repository to a public GitHub repository on the `main` branch.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
4. Your app will be live at `https://<username>.github.io/<repo-name>/`.

## Known Limits

- **Snapshot links**: The call sheet data lives in the `#s=...` URL hash. If you edit the sheet later, you must share the updated link.
- **URL length**: Very large call sheets produce long URLs.
- **No access control**: Anyone with the share link can read the sheet data.
- **Single shoot day**: Only one draft is stored at a time; no accounts, database, or multi-day management.
- **No overnight sorting**: 24-hour `HH:MM` strings sort lexicographically, so post-midnight times (e.g. `01:00`) sort before daytime calls.

## What I Would Do Next

- Short share links backed by a small database/API so updates don't require re-sharing.
- Overnight shoot support (e.g. wrap/offset handling for post-midnight times).
- AI scene-list import via a serverless function so API keys stay private.

## Notes

### AI tools used


### What I fixed by hand


### Hours spent

