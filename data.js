/* ==========================================================================
   TAMELASA website — content data
   Placeholder content. Items marked  sample: true  show a "Sample" badge.
   Later this file is replaced by data loaded from the database (Supabase),
   so the admin panel can add and edit these items without touching code.
   ========================================================================== */
window.TAMELASA_DATA = {

  /* University branches and their Instagram accounts */
  branches: [
    { id: "national", name: "TAMELASA National (Taifa)", short: "National", handle: "tamelasataifa", url: "https://www.instagram.com/tamelasataifa/", national: true },
    { id: "muhas",    name: "TAMELASA MUHAS",  short: "MUHAS",  handle: "tamelasamuhas",  url: "https://www.instagram.com/tamelasamuhas/",  uni: "Muhimbili University of Health and Allied Sciences" },
    { id: "kcmuco",   name: "TAMELASA KCMUCo", short: "KCMUCo", handle: "tamelasa_kcmc",  url: "https://www.instagram.com/tamelasa_kcmc/",  uni: "Kilimanjaro Christian Medical University College" },
    { id: "suza",     name: "TAMELASA SUZA",   short: "SUZA",   handle: "",               url: "",                                          uni: "State University of Zanzibar", pending: true },
    { id: "rucu",     name: "TAMELASA RUCU",   short: "RUCU",   handle: "tamelasa_rucu",  url: "https://www.instagram.com/tamelasa_rucu/",  uni: "Ruaha Catholic University" }
  ],

  /* News and announcements (newest first) */
  news: [
    { id: "n1", sample: true, title: "Sample announcement: welcome to the new TAMELASA website", date: "2027-01-10", category: "Announcement",
      summary: "This is a sample news item. Real announcements from the TAMELASA leadership will appear here once the website is live." },
    { id: "n2", sample: true, title: "Sample update: branch activities this semester", date: "2027-01-05", category: "Branches",
      summary: "Sample text showing how a branch update will look. Administrators can add photos and full articles from the admin panel." },
    { id: "n3", sample: true, title: "Sample notice: call for volunteers", date: "2026-12-20", category: "Opportunity",
      summary: "Sample text. Notices about volunteering, outreach and campaigns will be published in this format." }
  ],

  /* Events (upcoming and past are sorted automatically by date) */
  events: [
    { id: "e1", sample: true, title: "Sample event: national laboratory science seminar", date: "2027-03-12", time: "09:00", place: "To be announced", type: "Seminar",
      summary: "Sample description. Seminars, workshops, conferences and outreach programmes will be listed here with their date and place." },
    { id: "e2", sample: true, title: "Sample event: community health outreach", date: "2027-04-02", time: "08:30", place: "To be announced", type: "Outreach",
      summary: "Sample description of an outreach programme organised with university branches." },
    { id: "e3", sample: true, title: "Sample report: previous conference", date: "2026-11-15", time: "", place: "To be announced", type: "Conference",
      summary: "Past events stay on the site with their reports and photographs." }
  ],

  /* Opportunities: category must be one of the categories below */
  opportunityCategories: ["Scholarship", "Internship", "Conference", "Volunteering", "Research", "Career"],
  opportunities: [
    { id: "o1", sample: true, title: "Sample scholarship for medical laboratory students", category: "Scholarship", org: "Sample organisation", deadline: "2027-03-31", url: "#", summary: "Sample opportunity. Real scholarships will include eligibility and how to apply." },
    { id: "o2", sample: true, title: "Sample internship at a reference laboratory", category: "Internship", org: "Sample organisation", deadline: "2027-02-28", url: "#", summary: "Sample opportunity showing the internship layout." },
    { id: "o3", sample: true, title: "Sample call for abstracts: laboratory science conference", category: "Conference", org: "Sample organisation", deadline: "2027-04-15", url: "#", summary: "Sample conference opportunity." },
    { id: "o4", sample: true, title: "Sample volunteering opportunity: public health campaign", category: "Volunteering", org: "Sample organisation", deadline: "", url: "#", summary: "Sample volunteering opportunity." }
  ],

  /* Learning resources and documents.
     file: null  -> shown as "Coming soon". When a document is uploaded in the
     admin panel, file will hold its link and the Download button turns on. */
  resourceTypes: ["Guide", "Report", "Article", "Learning material", "Form"],
  resources: [
    { id: "r1", sample: true, title: "Sample document title (learning guide)", type: "Guide", year: "2027", format: "PDF", size: "", file: null, summary: "Placeholder showing how a guide will appear: title, type, year, file format and a Download button." },
    { id: "r2", sample: true, title: "Sample document title (event report)", type: "Report", year: "2027", format: "PDF", size: "", file: null, summary: "Placeholder showing how a conference or seminar report will appear." },
    { id: "r3", sample: true, title: "Sample document title (learning material)", type: "Learning material", year: "2027", format: "PDF", size: "", file: null, summary: "Placeholder for lecture notes, slides and other study material." }
  ],

  /* Leadership: names are added by TAMELASA; nothing is invented here */
  leadership: [
    { role: "President",         name: "Ndamie Maulidi Mtalima", term: "2026-2027", image: "leader-president.jpg" },
    { role: "Vice-President",    name: "Lucy Stanley Mariki",    term: "2026-2027", image: "leader-vice-president.jpg" },
    { role: "General Secretary", name: "Nancy Amani Peter",      term: "2026-2027", image: "leader-general-secretary.jpg" },
    { role: "Deputy Secretary",  name: "Ally Abrahman Said",     term: "2026-2027", image: "leader-deputy-secretary.jpg" },
    { role: "Treasurer",         name: "Rachel Alex Natai",      term: "2026-2027", image: "leader-treasurer.jpg" }
  ],

  /* Partners and supporters */
  partners: [
    { name: "QualiTracker", role: "Website development partner", url: "https://www.qualitracker.com/", logo: "qualitracker-logo.png" }
  ]
};
