# TAMELASA website (static front end)

Tanzania Medical Laboratory Students' Association. Plain HTML, CSS and JavaScript, no build step.
Brand colours follow the QualiTracker Brand Identity Kit 2026 (light and dark mode tokens).

## Put it on GitHub Pages

1. Create a new repository on GitHub (for example `tamelasa-website`).
2. Upload everything in this folder to the **root** of the repository (so `index.html` is at the top level).
3. In the repository go to **Settings > Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and Save.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/tamelasa-website/`.

All links are relative, so it works under that sub-path and later on a custom domain.
Open `index.html` directly in a browser to preview it without GitHub.

## Where to change things

| What | File |
|---|---|
| Email, social links, analytics, payment links, membership on/off | `assets/js/config.js` |
| News, events, opportunities, documents, leadership, branches, partners | `assets/js/data.js` |
| Colours, fonts, spacing | top of `assets/css/styles.css` |
| Logos | `assets/img/` |
| Page text (About, Membership, Data policy) | the `.html` files |

Items marked `sample: true` in `data.js` show a "Sample" badge. Delete them as real content arrives.

### Documents and downloads
Each resource in `data.js` has `file: null`, so its card shows "Coming soon". Put the PDF in a new `documents/` folder
and set `file: "documents/your-file.pdf"`. The Download button turns on automatically.
Later the admin panel will do this without editing code.

## Known gaps to confirm with TAMELASA

- **SUZA Instagram link:** the link supplied was identical to the KCMUCo one (`tamelasa_kcmc`), so SUZA is shown as "link to be confirmed". Set `handle` and `url` for `suza` in `data.js`.
- **Leadership roles** are examples. Names and photos need TAMELASA approval and permission.
- **About, vision, mission, objectives, history** are placeholders for TAMELASA's approved wording.
- **Data policy page** is a draft for TAMELASA to review.
- **Membership fee, payment links** are not set. Buttons say "Opens soon" until `config.js` is filled in.

## Analytics (privacy-friendly)

Off by default (`provider: "none"`). To turn on, create a Plausible or Umami account and set the provider in `config.js`.
Nothing loads until the visitor accepts the notice. See `TRACKING.md` for what is recorded.

### Tag every link you share (so WhatsApp and Instagram can be told apart)
WhatsApp often hides where a click came from. Add a tag to the link when you share it:

- WhatsApp: `https://YOUR-SITE/?utm_source=whatsapp&utm_medium=social`
- Instagram bio or story: `https://YOUR-SITE/?utm_source=instagram&utm_medium=social`
- A specific event: `https://YOUR-SITE/events.html?utm_source=whatsapp&utm_campaign=march-seminar`

## Not in this version (next steps)

Accounts (Supabase), member profiles and registration numbers, admin and super-admin panels, payment webhook, reports.
`config.js` already has empty fields for these.

## Developed by

QualiTracker, https://www.qualitracker.com/
