# Chips on the Go

Poker chips for when you only brought the cards. One phone runs the chips for the whole table, and it works with no internet.

It's a plain web app (HTML, CSS and JavaScript, no build step) that you add to your iPhone home screen from Safari.

## Where things are

- `docs/` is the whole app. GitHub Pages serves this folder.
  - `index.html` is the page, `css/app.css` the look, `js/` the code (one file per screen in `js/screens/`).
  - `sw.js` saves the app on the phone so it works offline.
  - `manifest.webmanifest` and `icons/` make it look like an app on the home screen.
- `tools/serve.mjs` is a tiny server for testing on the computer: `node tools/serve.mjs`, then open http://localhost:5173
- `tools/make-icons.ps1` redraws the app icons.

## Put it online (GitHub Pages)

1. Push this repo to GitHub.
2. On GitHub: **Settings → Pages → Build and deployment → Deploy from a branch**, pick your branch and the **/docs** folder, then Save.
3. After a minute it's live at `https://<your-username>.github.io/<repo-name>/`.

## Put it on your iPhone

1. Open that link in **Safari**.
2. Tap **Share → Add to Home Screen**.
3. Open it from the home screen once while you have internet. After that it works offline.

## Updating it

Push your changes. The app always opens instantly from the copy saved on the phone, then quietly downloads the newest files if there's internet, so changes show up the time after that. If you add a new file to `docs/`, also add it to the `FILES` list in `docs/sw.js` and bump `VERSION` (v1 → v2).

## Works on any screen

Phones get the upright table. Computers, iPads and phones turned sideways get a wide table. On a computer: arrow keys or +/− change the player count, Enter goes to the next step, Esc goes back.

## Notes

- Saved games live in the phone's browser storage. Apps added to the home screen keep their data. Plain Safari tabs can lose it if unused for a while.
- iPhone Safari can't vibrate, so nothing in the app depends on vibration.
