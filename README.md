# BolBridge
 
**Untangle a voice note transcript.** Turn mixed English and Roman Urdu into a handoff for each support team. Mask common identifiers before exporting.

[Live demo](https://bolbridge-rafay.netlify.app/) · [Technical notes](GUIDE.md) · [Release notes](RELEASE.md)

![BolBridge workspace](preview.webp)

## Try it

Paste ‘Mera card do baar charge hua aur parcel abhi tak nahi aya’. Check both routes before export.

## Approach

A rule-based splitter handles common English and Roman Urdu conjunctions. A text classifier ranks six destinations. Editable assignments take priority. Identifier patterns are incomplete. Always review the masked text before sending it anywhere.

The companion **Trainer** view lets you explore a second workflow. Route English and Roman Urdu support requests, inspect word-level evidence and retrain from corrections.

## Run locally

Serve the static directory with Python 3 and open [localhost](http://127.0.0.1:8000/).

    python -m http.server 8000 --bind 127.0.0.1 --directory web

Run the 11 checks with Node.js 22 or newer.

    npm test

## Layout

- `web/core.js` implements the new experiment, with interaction and rendering in `web/tool.js`.
- `web/lab.html` contains the companion workspace.
- `tests/` includes automated numerical and behavior checks.
- `GUIDE.md` documents the method, limitations and data.

Inputs are processed locally. No hosted API, secret or package installation is required for the demo. See the bundled notices for font, icon and data credits.

Part of Rafay Qureshi’s studio. Built with AI assistance.
