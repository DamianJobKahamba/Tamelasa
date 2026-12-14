# What the site records (aggregate only)

Only after a visitor accepts the notice, and only once a provider is set in `assets/js/config.js`.

## Automatic (from the analytics tool)
Visits, pages and time on page, region and city, device and connection, new vs returning, traffic source
(and UTM tags such as `utm_source=whatsapp`).

## Custom events in this site

| Event | When | Properties |
|---|---|---|
| `join_click` | "Join" or "Become a member" button | `where` |
| `membership_start` | Join button when registration is open | |
| `member_login_click` | Member login | |
| `donation_click` | Donate button when open | |
| `apply_click` | "Apply / learn more" on an opportunity | `category`, `title` |
| `opportunity_filter` | Category chip chosen | `category` |
| `resource_download` | Download button on a document | `type`, `title` |
| `site_search` | Resource search (after a pause) | `term`, `area` |
| `social_click` | Instagram link | `channel`, `branch`, `where` |
| `email_click` | Email link | `where` |
| `partner_click` / `partner_enquiry_click` | Partner links | `partner` |
| `developer_click` | Footer credit | |
| `contact_submit` | Contact form | `method` |
| `scroll_depth` | 25, 50, 75, 100 percent on pages with `data-scroll-depth` (News) | `percent`, `page` |

Add tracking to any link or button with `data-track="event_name"` and extra `data-track-something="value"` attributes.

## Added when accounts and payments are built
Registration started vs completed, registrations by university and region, member growth,
payment started vs completed (from the payment provider's confirmation), membership vs donation totals.

## Principles
- Counts and groups, not profiles of individuals.
- Nothing is sent before the visitor accepts.
- Data is used only as TAMELASA authorises (see `privacy.html`).
