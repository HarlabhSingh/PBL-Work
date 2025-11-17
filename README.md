MUJ Lost & Found — Static Demo

This is a lightweight static demo of a lost & found website built with plain HTML/CSS/JS and localStorage for persistence.

Files created:
- index.html — Landing page with quick actions
- report.html — Report Lost/Found item form (image upload supported)
- browse.html — Browse and search reports
- dashboard.html — Simple user dashboard showing own reports
- styles.css — Shared styling and responsive layout
- script.js — Client-side logic storing items to localStorage

How to run:
1. Open `index.html` in your browser (double-click the file or use a local static server).
2. Use "Report an Item" to submit examples; items are stored in localStorage (demo only).

Notes & next steps:
- For production, wire the forms to a backend API (POST /api/items, GET /api/items). The current code stores items in `localStorage` under the key `muj_lf_items`.
- The demo supports image previews (stored as data-URLs). Keep uploads small to avoid large localStorage usage.
- To clear demo data: open the browser DevTools → Application → Local Storage → clear `muj_lf_items` and `muj_user`.

If you want, I can:
- Add a small server (Express) to persist items to disk and provide authentication.
- Improve matching logic (auto-suggest potential matches when reporting).
- Add map integration for location-based filtering.

