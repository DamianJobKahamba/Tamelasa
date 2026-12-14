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
    open: false,
    signupUrl: "",          // e.g. "app/signup.html" once accounts are built
    loginUrl: "",
    feeLabel: "To be confirmed by TAMELASA"
  },
  donations: {
    open: false,
    donateUrl: ""           // the open-amount payment link, once created
  },

  supabase: { url: "", anonKey: "" }   // public anon key only, added in the accounts step
};
