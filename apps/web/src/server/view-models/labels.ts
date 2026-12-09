import type { Locale } from "@portfolio/contracts";

/**
 * Display strings that live inside view models (VMs are display-ready, D62).
 * Phase 12 moves these into next-intl message files; the shape stays.
 */
const en = {
  present: "Present",
  resume: "Download résumé",
  contact: "Contact",
  contactHeading: "Have a role, a project or a question? Let's talk.",
  contactIntro:
    "Have a role, a project or a question? Send a message and I'll reply by email. No phone, please.",
  wakeLabel: "Wakes in up to a minute",
  blogEmpty: "First posts on the way. Follow along with RSS.",
  shareLinkedIn: "LinkedIn",
  shareX: "X",
  shareFacebook: "Facebook",
  copyLink: "Copy link",
  factBased: "Based in",
  factNow: "Now",
  factStack: "Works with",
  factSince: "Building for the web since",
  factEducation: "Education",
  at: "at",
  home: "Home",
  projects: "Projects",
  blog: "Blog",
  about: "About",
  articles: "Articles",
  talks: "Talks",
  courses: "Courses",
  community: "Community",
  awards: "Awards",
  press: "Press",
  uses: "Uses",
  inviteTalk: "Invite me to speak",
  english: "English",
  bangla: "বাংলা",
  kindContribution: "Contribution",
  kindOrganiser: "Organising",
  kindMentor: "Mentoring",
  kindJury: "Jury",
  soonArticles: "Writing for publications in 2027. Until then, the blog has the latest posts.",
  soonTalks: "Talks and workshops will be listed here. Want one at your event? Get in touch.",
  soonCourses: "Courses and lessons are on the way.",
  soonCommunity: "Contributions, meetups and mentoring will be listed here.",
  soonAwards: "Awards and recognition will be listed here.",
  soonPress: "Press mentions will be listed here.",
  soonUses: "The tools and setup I use every day.",
} as const;

export type Labels = { [K in keyof typeof en]: string };

const bn: Labels = {
  present: "বর্তমান",
  resume: "জীবনবৃত্তান্ত ডাউনলোড",
  contact: "যোগাযোগ",
  contactHeading: "কোনো চাকরি, প্রজেক্ট বা প্রশ্ন? কথা বলি।",
  contactIntro:
    "কোনো চাকরি, প্রজেক্ট বা প্রশ্ন থাকলে বার্তা পাঠান, আমি ইমেইলে উত্তর দেব। ফোন নয়, অনুগ্রহ করে।",
  wakeLabel: "চালু হতে এক মিনিট পর্যন্ত লাগতে পারে",
  blogEmpty: "প্রথম লেখাগুলো আসছে। RSS দিয়ে সাথে থাকুন।",
  shareLinkedIn: "LinkedIn",
  shareX: "X",
  shareFacebook: "Facebook",
  copyLink: "লিংক কপি",
  factBased: "অবস্থান",
  factNow: "এখন",
  factStack: "কাজ করি",
  factSince: "ওয়েবে কাজ শুরু",
  factEducation: "শিক্ষা",
  at: "-এ",
  home: "হোম",
  projects: "প্রজেক্ট",
  blog: "ব্লগ",
  about: "পরিচিতি",
  articles: "আর্টিকেল",
  talks: "টক",
  courses: "কোর্স",
  community: "কমিউনিটি",
  awards: "পুরস্কার",
  press: "প্রেস",
  uses: "যা ব্যবহার করি",
  inviteTalk: "বক্তা হিসেবে আমন্ত্রণ জানান",
  english: "English",
  bangla: "বাংলা",
  kindContribution: "অবদান",
  kindOrganiser: "আয়োজন",
  kindMentor: "মেন্টরিং",
  kindJury: "বিচারক",
  soonArticles: "২০২৭ সালে অন্যান্য প্ল্যাটফর্মে লেখা আসছে। ততদিন ব্লগে নতুন লেখা পাবেন।",
  soonTalks: "টক ও ওয়ার্কশপ এখানে থাকবে। আপনার ইভেন্টে চান? যোগাযোগ করুন।",
  soonCourses: "কোর্স ও লেসন আসছে।",
  soonCommunity: "অবদান, মিটআপ ও মেন্টরিং এখানে থাকবে।",
  soonAwards: "পুরস্কার ও স্বীকৃতি এখানে থাকবে।",
  soonPress: "প্রেসে উল্লেখ এখানে থাকবে।",
  soonUses: "প্রতিদিন যে টুল ও সেটআপ ব্যবহার করি।",
};

export const labels = (locale: Locale): Labels => (locale === "bn" ? bn : en);

const INTL: Record<Locale, string> = { en: "en-US", bn: "bn-BD" };

/** "2021-03" → "Mar 2021" (Bengali digits and month names in bn-BD). */
export function formatMonth(ym: string, locale: Locale): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y) return ym;
  if (!m)
    return new Intl.DateTimeFormat(INTL[locale], { year: "numeric" }).format(
      new Date(Date.UTC(y, 0, 1)),
    );
  return new Intl.DateTimeFormat(INTL[locale], {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export function formatPeriod(start: string | null, end: string | null, locale: Locale): string {
  if (!start) return end ? formatMonth(end, locale) : "";
  return `${formatMonth(start, locale)} – ${end ? formatMonth(end, locale) : labels(locale).present}`;
}

/** "9 Dec 2026". */
export function formatDate(d: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(d);
}

export const localePath = (locale: Locale, href: string) =>
  locale === "en" ? href : `/${locale}${href === "/" ? "" : href}`;
