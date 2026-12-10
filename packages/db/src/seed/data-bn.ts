/**
 * Bangla seed (Phase 12, bn6). Written by Claude to the style guide: চলিত
 * ভাষা, "আপনি", product names in Latin script, ফ্রন্টএন্ড/ব্যাকএন্ড/ডাটাবেস/অ্যাপ,
 * no typed digits for dates (the site formats them). The owner skims this
 * (bn9); until then the admin shows these rows as "Needs review".
 *
 * Only what the plan lists is translated: profile, experience, education,
 * skill-group names and the featured five. Archive projects fall back to
 * English, and the site marks them lang="en".
 */

export const profileBn = {
  name: "মো. সাব্বির হোসেন",
  headline: "Full-stack Developer",
  stackLine: "React · Next.js · TypeScript · Node.js · NestJS",
  tagline: "ঢাকা থেকে কাজ করি। ইন্টারফেস থেকে ডাটাবেস পর্যন্ত, পুরো ওয়েব অ্যাপ নিজ হাতে বানাই।",
  location: "ঢাকা, বাংলাদেশ",
  bioMd: [
    "২০২১ সাল থেকে ওয়েবে কাজ করছি: প্রথমে ইন্টার্নশিপ, তারপর জুনিয়র ডেভেলপার, আর ২০২৪ সালের নভেম্বর থেকে পুরোদমে প্রোডাক্টের কাজ। ফ্রন্টএন্ডে React ও Next.js, ব্যাকএন্ডে Node.js ও NestJS, আর পুরোটা জুড়ে TypeScript।",
    "Techgeen-এ একটি অভ্যন্তরীণ PDF টুলস অ্যাপের ফ্রন্টএন্ড ও ব্যাকএন্ড দুটোই আমার দায়িত্বে। আমি অথেনটিকেটেড REST API বানাই, রিলেশনাল ও ডকুমেন্ট ডাটাবেস ডিজাইন করি, আর স্টেজিং পর্যন্ত CI/CD সহ Docker-ভিত্তিক মনোরিপো সাজাই।",
    "কাজে AI কোডিং টুল ব্যবহার করি, আর ওরা যে কোড লেখে তার প্রতিটি লাইন নিজে পড়ি ও পরীক্ষা করি।",
  ].join("\n\n"),
  knownFor: [
    "একটি পুরোনো ফ্রন্টএন্ডের প্রথম লোড ৬–৭ সেকেন্ড থেকে প্রায় ১ সেকেন্ডে নামিয়েছি (EBITANS)।",
    "একটি অভ্যন্তরীণ PDF টুলস অ্যাপের ফ্রন্টএন্ড ও ব্যাকএন্ড দুটোই আমার (Techgeen)।",
    "Dua & Raka'ah বানিয়েছি ইংরেজি ও বাংলায়: অফলাইনে চলে, বুকমার্ক সিঙ্ক হয়।",
  ],
} as const;

export const experienceBn: Record<
  string,
  { company?: string; role?: string; location?: string; bullets?: string[]; note?: string }
> = {
  exp_techgeen: {
    company: "Techgeen",
    role: "Full Stack Developer",
    location: "ঢাকা",
    bullets: [
      "একটি অভ্যন্তরীণ PDF টুলস অ্যাপের ফ্রন্টএন্ড ও ব্যাকএন্ড আমার দায়িত্বে (কোম্পানির নিজস্ব ও প্রাইভেট: কোনো রিপো বা লাইভ লিংক নেই)।",
      "ক্লায়েন্টদের প্রোডাক্টের জন্য Redux ও TanStack Query দিয়ে Next.js ও React ইন্টারফেস বানাই।",
      "Docker ও স্টেজিং পর্যন্ত CI/CD সহ একটি শেয়ার্ড মনোরিপোতে কাজ করি।",
    ],
  },
  exp_ebitans: {
    company: "EBITANS",
    role: "Front-end Developer",
    location: "ঢাকা",
    bullets: [
      "একটি পুরোনো ফ্রন্টএন্ডের প্রথম লোড ৬–৭ সেকেন্ড থেকে প্রায় ১ সেকেন্ডে নামিয়েছি।",
      "কম্পোনেন্টের পুনঃব্যবহারযোগ্যতা প্রায় ৫০% বাড়িয়েছি, যাতে টিমের সপ্তাহে ১১ ঘণ্টার বেশি সাশ্রয় হয়েছে।",
      "Figma ডিজাইনকে React ও Next.js পেজে রূপ দিয়েছি; নতুন ডেভেলপারদের মেন্টরিং করেছি।",
    ],
  },
  exp_gap_2022: { note: "শেখা ও ব্যক্তিগত প্রজেক্টে সময় দিয়েছি" },
  exp_beautysiaa: {
    company: "Beautysiaa Ltd.",
    role: "Junior Web Developer",
    location: "ঢাকা",
    bullets: [
      "কাস্টম HTML, CSS ও JavaScript দিয়ে রেসপন্সিভ WordPress সাইট বানিয়েছি ও দেখভাল করেছি।",
      "ডেভেলপমেন্ট ম্যানেজার ও প্রোডাক্ট টিমের কাছ থেকে আসা বাগ ঠিক করেছি ও ফিচারের অনুরোধ সামলেছি।",
      "ব্যবহারকারীদের কাছ থেকে প্রয়োজন জেনেছি এবং প্রোডাক্ট টিমের সঙ্গে এস্টিমেশন সেশনে অংশ নিয়েছি।",
    ],
  },
  exp_expert_consortium: {
    company: "Expert Consortium Ltd.",
    role: "Front-end Developer Intern",
    location: "ঢাকা",
  },
};

export const educationBn: Record<string, { org: string; title: string; location: string }> = {
  edu_diu: {
    org: "ড্যাফোডিল ইন্টারন্যাশনাল ইউনিভার্সিটি",
    title: "কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং-এ বিএসসি",
    location: "ঢাকা",
  },
  edu_ict_uxui: { org: "আইসিটি বিভাগ", title: "UX/UI ডিজাইন", location: "" },
  edu_bohubrihi: { org: "বহুব্রীহি", title: "ফুল স্ট্যাক ওয়েব ডেভেলপমেন্ট", location: "" },
};

export const skillGroupNamesBn: Record<string, string> = {
  frontend: "ভাষা ও ফ্রন্টএন্ড",
  backend: "ব্যাকএন্ড ও নিরাপত্তা",
  databases: "ডাটাবেস ও ORM",
  containers: "কন্টেইনার ও মনোরিপো",
  cicd: "CI/CD ও ক্লাউড",
  testing: "টেস্টিং ও চর্চা",
  state: "স্টেট ও ডেটা",
  ai: "AI-সহায়ক ডেভেলপমেন্ট",
};

export const projectsBn: Record<string, { title: string; summary: string; note?: string }> = {
  "dua-rakaah": {
    title: "Dua & Raka'ah",
    summary:
      "কুরআন ও সুন্নাহর দোয়া, দিনের প্রতিটি মুহূর্তের জন্য, সঙ্গে নামাজের সময়, হিজরি তারিখ ও তিলাওয়াত। ইংরেজি ও বাংলায়, বিনামূল্যে, অফলাইনে চলে; Google দিয়ে সাইন ইন করলে বুকমার্ক সিঙ্ক হয়।",
  },
  "photo-booth": {
    title: "Photo Booth",
    summary:
      "Threads-ধাঁচের একটি ফুল-স্ট্যাক ছবি-শেয়ারিং অ্যাপ: ছবি পোস্ট করুন, লাইক ও রিপ্লাই দিন তাৎক্ষণিক আপডেটে, নোটিফিকেশন পান, প্রিভিউসহ শেয়ার লিংক আর ইমেইলে পাসওয়ার্ড রিসেট।",
    note: "অলস থাকলে API ঘুমিয়ে যায়, জেগে উঠতে এক মিনিট পর্যন্ত লাগতে পারে।",
  },
  "cognition-x": {
    title: "CognitionX",
    summary:
      "কথোপকথনভিত্তিক একটি AI চ্যাট অ্যাপ: Google সাইন-ইনে কথোপকথন ব্যক্তিগত থাকে, অতিথিরা সংরক্ষণ ছাড়াই চ্যাট করতে পারেন, উত্তর আসে Markdown-এ আর কোড থাকে হাইলাইট করা; Gemini শুধু সার্ভার থেকে ডাকা হয়।",
  },
  "ai-studio": {
    title: "AI Studio",
    summary:
      "Pollinations API দিয়ে প্রম্পট থেকে ছবি, কণ্ঠ ও লেখা তৈরি করে, সঙ্গে প্রিসেট, সিড দিয়ে পুনরায় তৈরি করা যায় এমন ব্যাচ, আর IndexedDB-তে রাখা ডাউনলোড।",
  },
  "car-reservation-invoice": {
    title: "Car Reservation & Invoice",
    summary:
      "গাড়ি ভাড়ার রিজার্ভেশন ফ্লো সহ একটি ইনভয়েস বিল্ডার: ঐচ্ছিক চার্জ, প্রোমো কোড, লাইভ মোট হিসাব, আর A4 ইনভয়েস যা প্রিন্ট বা PDF হিসেবে সেভ করা যায়।",
  },
};
