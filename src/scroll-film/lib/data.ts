/** All narrative copy and timings. Copy comes from the designer's artifact. */

export const TITLE = "Thousands of Kilometers, One Promise";

export type Beat = {
  n: string;
  place: string;
  when?: string;
  /** in/out points in the journey film, seconds */
  a: number;
  b: number;
  text: string;
};

export const BEATS: Beat[] = [
  { n: "01", place: "Afghanistan", when: "Spring 1998", a: 0, b: 2.875, text: "I was eight years old when we left everything behind. Our home, our street, our country. War leaves you no choice. With my family and a group of fifty people, we started walking toward a better future." },
  { n: "02", place: "Pakistan", a: 2.875, b: 5.833, text: "The first border. I didn’t understand where we were going, only that we couldn’t go back. It was dark and crowded at the border." },
  { n: "03", place: "Iran", a: 5.833, b: 7.792, text: "Days turned into weeks. We kept walking, even when our legs didn’t want to anymore." },
  { n: "04", place: "Turkmenistan", a: 7.792, b: 9.375, text: "At night, I looked up at the stars and wondered if a place was waiting for us somewhere." },
  { n: "04", place: "Turkmenistan", a: 9.375, b: 12.833, text: "For days we climbed a mountain kilometers high, until we reached the top and saw nothing but clouds beneath our feet." },
  { n: "05", place: "Russia", when: "Moscow", a: 12.833, b: 16.708, text: "A city so big and so cold. Still, we were together, and that was enough to keep going." },
  { n: "06", place: "Ukraine", a: 16.708, b: 20.083, text: "We crawled under barbed wire in the dark just to reach the other side. Every border was fear. Every step was hope." },
  { n: "07", place: "Romania", a: 20.083, b: 22.25, text: "In Romania, we slept in a cornfield for four nights. No roof, no bed, just the ground beneath us and the silence of the night. That’s where I learned what survival means." },
  { n: "08", place: "Czechia", a: 22.25, b: 23.625, text: "We got back up and kept walking, country after country, getting closer to a new life." },
  { n: "09", place: "Austria", a: 23.625, b: 25.083, text: "Slowly the landscape changed, and with it something inside us changed too. A different future finally felt close." },
  { n: "09", place: "Germany", a: 25.083, b: 26.708, text: "We were almost there. With every step, the hope of a new life grew stronger. The Netherlands was finally within reach." },
  { n: "10", place: "The Netherlands", when: "August 1999", a: 26.708, b: 28.4, text: "After eleven countries, we arrived in the Netherlands. I had nothing except my family and a promise: that this journey would not be for nothing." },
  { n: "10", place: "The Netherlands", when: "August 1999", a: 28.4, b: 30, text: "I promised my parents that before I turned thirty, I would become successful, become a millionaire, make them proud, and repay them for everything. That promise drove every step that followed." },
];

export const TODAY = "Today, I look back at that eight-year-old boy. Everything I’ve built started with that first step.";
export const LAST_LINE = "I never stopped walking.";

/** The eleven countries, followed by the promise made in the Netherlands. */
export const ROUTE = [
  { code: "AFG", name: "Afghanistan", t: 0 },
  { code: "PAK", name: "Pakistan", t: 2.875 },
  { code: "IRN", name: "Iran", t: 5.833 },
  { code: "TKM", name: "Turkmenistan", t: 7.792 },
  { code: "RUS", name: "Russia", t: 12.833 },
  { code: "UKR", name: "Ukraine", t: 16.708 },
  { code: "ROU", name: "Romania", t: 20.083 },
  { code: "CZE", name: "Czechia", t: 22.25 },
  { code: "AUT", name: "Austria", t: 23.625 },
  { code: "DEU", name: "Germany", t: 25.083 },
  { code: "NLD", name: "Netherlands", t: 26.708 },
  { code: "NLD-PROMISE", name: "Netherlands — the promise", t: 28.4 },
];

export const FOUNDER = {
  first: "Ajmal",
  last: "Gholzad",
  roles: "Entrepreneur · Business Builder · Founder",
  quote:
    "I’ve spent more than 15 years turning opportunities into operating businesses — from marketing and iPhone distribution to e-commerce and AI software.",
};

export const CLIMB = {
  title: ["The climb was", "never linear."],
  years: ["2000", "2005", "2010", "2015", "2020", "2025", "2026", "2027", "2028"],
};

export const VISION = {
  title: ["One Vision.", "Multiple Businesses."],
  body: [
    "Each company operates in a different space, but they share the same foundation — practical experience, technology, international relationships and a strong focus on long-term growth.",
    "From moving products across borders to building technology for global traders, every venture is part of a bigger journey.",
  ],
};

export const PACK_INTRO = "Europe’s trusted Apple distributor since 2014.";

export const PACK = [
  { h: ["Connected", "across markets."], p: "Coolmix connects trusted suppliers and buyers across the global consumer electronics industry.", a: 2.35, b: 4.95 },
  { h: ["Apple at scale."], p: "From brand-new to premium pre-owned devices, we supply Apple products to businesses worldwide.", a: 5.05, b: 7.4 },
  { h: ["Beyond", "connectivity."], p: "We distribute Starlink products, bringing satellite connectivity solutions to international markets.", a: 7.5, b: 8.8 },
  { h: ["Packed for", "the journey."], p: "From careful packaging to international shipping, we move products across borders with precision.", a: 8.9, b: 10.35 },
  { h: ["Built on trust."], p: "Since 2014, Coolmix has built long-term relationships with trading partners around the world.", link: "Explore Coolmix", a: 10.45, b: 99 },
];

export const LOGISTICS = {
  eyebrow: "Global Logistics",
  title: "From our warehouse to yours",
  lines: [
    "Packed with care, ready for the road.",
    "Connecting your business to Apple wholesale across borders.",
  ],
};

export const YACHTS = {
  intro: ["Experience Unmatched", "Luxury with Dubai", "Marina Yachts."],
  head: ["Beyond the Horizon,", "Into Luxury."],
  lead: "Discover Dubai from a different perspective.",
  body: "Dubai Marina Yachts brings luxury, leisure and the open sea together, offering unforgettable yachting experiences against the backdrop of Dubai’s iconic skyline.",
  nextLead: "Every journey deserves something extraordinary.",
  nextBody: "From private yacht experiences to Dubai's breathtaking coastline, we bring together comfort, elegance and exceptional moments on the water.",
  url: "https://dubaimarinayachts.ae/",
  urlLabel: "dubaimarinayachts.ae",
};

export const GSM = {
  tagline: "Connect. Trade. Grow.",
  appUrl: "https://apps.apple.com/in/app/gsmfeed/id6759554515",
  appHead: ["Available on", "App Store"],
  appBody: "Download the gsmfeed app today and join the global trading community.",
};

export const BORDERS = {
  title: ["Built Across", "Borders"],
  head: "From Dubai to the world.",
  lead: "Business today has no single address.",
  body: [
    "Gholzad's companies operate through international relationships, partners and markets across Europe, the Middle East, Hong Kong and other global trading hubs.",
    "This international perspective allows ideas, products and technology to move between markets creating opportunities that go beyond borders.",
  ],
  close: ["Global thinking.", "Local execution."],
};

export const FOOTER = {
  head: ["Let’s Build the", "Future Together"],
  body: "Every great opportunity starts with a conversation.",
  closing: "Connect with us to explore ideas, create partnerships and turn possibilities into meaningful progress.",
  social: [
    { label: "Email", href: "mailto:ajmal@gholzad.com" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/ajmal-gholzad/" },
    { label: "Instagram", href: "https://www.instagram.com/ajmalglobal/" },
  ],
};

/** Chapter index for the progress indicator. `id` is the section element id. */
export const CHAPTERS = [
  { id: "journey", label: "One Promise" },
  { id: "founder", label: "Founder", autoplay: true },
  { id: "climb", label: "The Climb" },
  { id: "vision", label: "One Vision" },
  { id: "coolmix", label: "Coolmix" },
  { id: "logistics", label: "Logistics", autoplay: true },
  { id: "yachts", label: "Dubai Marina Yachts" },
  { id: "gsmfeed", label: "gsmfeed" },
  { id: "projectmix", label: "Projectmix", autoplay: true },
  { id: "borders", label: "Built Across Borders" },
] as const;
