/* ==========================================================================
   TAMELASA website — configuration
   Everything you are likely to change later is in this one file.
   ========================================================================== */
window.TAMELASA_CONFIG = {
  org: {
    name: "Tanzania Medical Laboratory Students' Association",
    short: "TAMELASA",
    tagline: "Medical Laboratory, the Engine of Modern Medicine",
    email: "tamelasatanzania@gmail.com"
  },

  /* Social accounts (Instagram handles are the part after instagram.com/) */
  social: {
    national: { label: "TAMELASA National", handle: "tamelasataifa", url: "https://www.instagram.com/tamelasataifa/" }
  },

  /* Developer credit shown in the footer */
  developer: { name: "QualiTracker", url: "https://www.qualitracker.com/" },

  /* ------------------------------------------------------------------------
     Analytics (privacy-friendly, aggregate only). Nothing loads until the
     visitor accepts the notice, and nothing is sent while provider = "none".
     Set ONE provider when you have an account:
       provider: "plausible"  -> domain: "yourdomain.org"
       provider: "umami"      -> scriptSrc: "https://.../script.js", websiteId: "xxxx"
     ------------------------------------------------------------------------ */
  analytics: {
    provider: "none",
    domain: "",
    scriptSrc: "",
    websiteId: "",
    debug: false           // true = print tracked events in the browser console
  },

  /* ------------------------------------------------------------------------
     Membership / payments (filled in when the backend and payment provider
     are ready). While these are empty the Join buttons show "Opens soon".
     NEVER put secret keys in this file — it is public.
     ------------------------------------------------------------------------ */
  membership: {
    open: true,
    signupUrl: "signup.html",
    loginUrl: "login.html",
    feeLabel: "To be confirmed by TAMELASA"
  },
  /* Donation and membership payment links are managed by a super admin inside
     the admin panel (Payments tab), not here. */
  donations: { open: true },

  /* Universities offered on the member profile form (the last choice,
     "Other", lets a member type their own). Edit this list as branches grow. */
  universities: [
    "Muhimbili University of Health and Allied Sciences (MUHAS)",
    "Kilimanjaro Christian Medical University College (KCMUCo)",
    "State University of Zanzibar (SUZA)",
    "Ruaha Catholic University (RUCU)"
  ],

  /* Supabase: project address and PUBLISHABLE key only.
     Never put the secret key in this file. It is public. */
  supabase: {
    url: "https://frvtbbccrcgglfpsccze.supabase.co",
    publishableKey: "sb_publishable_0Q-EAuNtRBejGarVXjf6Fw_An8RZVrq"
  }
};
