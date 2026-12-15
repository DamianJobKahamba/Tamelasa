# TAMELASA website (static front end)

Tanzania Medical Laboratory Students' Association. Plain HTML, CSS and JavaScript, no build step.
Brand colours follow the QualiTracker Brand Identity Kit 2026 (light and dark mode tokens).

## Put it on GitHub Pages

1. Create a new repository on GitHub (for example `tamelasa-website`).
2. Upload every file in this folder at once. There are no sub-folders, so everything sits at the top level next to `index.html`.
3. In the repository go to **Settings > Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and Save.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/tamelasa-website/`.

All links are relative, so it works under that sub-path and later on a custom domain.
Open `index.html` directly in a browser to preview it without GitHub.

## Where to change things

| What | File |
|---|---|
| Email, social links, analytics, payment links, membership on/off | `config.js` |
| News, events, opportunities, documents, leadership, branches, partners | `data.js` |
| Colours, fonts, spacing | top of `styles.css` |
| Logos | the `.png` files |
| Page text (About, Membership, Data policy) | the `.html` files |

Items marked `sample: true` in `data.js` show a "Sample" badge. Delete them as real content arrives.

### Documents and downloads
Each resource in `data.js` has `file: null`, so its card shows "Coming soon". Upload the PDF next to the other files
and set `file: "your-file.pdf"`. The Download button turns on automatically.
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


---

## Accounts, admin panel and payments (Supabase)

Files added: `supabase-setup.sql`, `app.js`, `auth.js`, `admin.js`, `signup.html`, `login.html`, `reset.html`, `profile.html`, `admin.html`.

### One-time setup (about 10 minutes)
1. **Run the database script.** Supabase dashboard > SQL Editor > New query > paste all of `supabase-setup.sql` > Run. It is safe to run once.
2. **Auth URLs.** Dashboard > Authentication > URL Configuration: set *Site URL* to your GitHub Pages address (for example `https://your-name.github.io/your-repo/`) and add the same address, plus `.../reset.html`, under *Redirect URLs*.
3. **Create your account** on the live site (`signup.html`) and confirm the email.
4. **Make yourself the first super admin.** SQL Editor, run (with your own email):
   `update public.profiles set role = 'super_admin' where email = 'you@example.com';`
   After that, give other people access from the admin panel > Access tab. You never need SQL again for roles.
5. **Add the payment links.** Admin panel > Payments > Add payment link: one *Membership fee* link and one *Donation* link, created in the payment provider's dashboard and paying into TAMELASA's own account.
6. Upload all files to GitHub (all at the top level, no folders).

### Keys: what goes where
- `config.js` holds the project URL and the **publishable** key only. These are safe to be public.
- The **secret** key must never be put in any file, in GitHub, or in a chat. If it was ever exposed, regenerate it in Supabase.

### Before launch
- The default Supabase email sender is heavily rate-limited. Set up custom SMTP (Authentication > SMTP Settings) so confirmation and reset emails always arrive.
- Free Supabase projects can pause after a period of inactivity. Check the current limits and keep a periodic visit or upgrade.
- Payment confirmation is manual in Phase 1: a super admin checks the payment in the provider dashboard, then uses *Confirm payment* on the member. Automatic confirmation by webhook is Phase 2 (needs a small backend function).

### Roles
- **Member:** own profile only.
- **Admin:** news, events, opportunities, documents; member list and reports.
- **Super admin:** all of that, plus roles, payment links and payment records.
These rules are enforced in the database, not just hidden in the page.

### Content
Until you add items in the admin panel, the site shows the sample content from `data.js`. As soon as one published item exists for a type (news, events, opportunities, documents), the site uses the database items for that type.

## Starter content (seed-content.sql)
After the main setup script, run `seed-content.sql` once in Supabase > SQL Editor. It adds 7 news items, 1 event, 7 opportunities and 9 link-only documents. Running it twice does not create duplicates. Edit or delete any item in the admin panel > Content.
Documents are link-only ("View at publisher"). Upload a file instead only when you are allowed to re-host it.
The permissions (GRANT) block is now at the end of `supabase-setup.sql`.
