export type Product = {
  slug: string;
  name: string;
  logo: string;
  category: string;
  tagline: string;
  description: string;
  details: string[];
  url: string;
  video: { webm: string; mp4: string };
  metrics: Array<{ value: string; label: string }>;
};
export const products: Product[] = [
  {
    slug: "projectmix",
    name: "Projectmix",
    logo: "/images/logo/projectmix-logo.svg",
    category: "Trading ERP & Automation",
    tagline: "Revolutionizing Your Trading Business with Smart Automation",
    description: "The world’s first advanced ERP solution designed to streamline trading operations effortlessly.",
    details: [
      "Experience the world’s first advanced ERP solution designed to streamline your trading operations effortlessly. Our advanced, user-friendly software requires no manual, making automation simpler than ever.",
      "At Projectmix, we integrate all-in-one solutions such as KYC-approved customer management, order processing, testing, quality control, returns and repairs management, and seamless shipping workflows—all in one platform.",
      "Supercharge your trading business with automation, machine learning, and autopilot capabilities, all seamlessly embedded in our powerful Projectmix software.",
    ],
    url: "https://projectmix.ai/",
    video: { webm: "/images/content/projectmix.WEBM", mp4: "/images/content/projectmix.mp4" },
    metrics: [
      { value: "All-in-one", label: "Trading operations" },
      { value: "KYC", label: "Customer workflows" },
      { value: "AI", label: "Automation layer" },
    ],
  },
  {
    slug: "coolmix",
    name: "Coolmix",
    logo: "/images/logo/coolmix-logo.svg",
    category: "Apple Device Distribution",
    tagline: "Your Trusted Partner for Used Apple Devices",
    description: "A leading distributor providing consistent access to a substantial inventory of used Apple devices.",
    details: [
      "With over a decade of experience, Coolmix® stands as a leading distributor of used Apple devices. We provide access to a massive inventory, ensuring a consistent supply of the latest iPhones, iPads, and MacBooks.",
      "Recognized as one of the most trusted European distributors, Coolmix® proudly participates in key exhibitions and events across multiple countries, showcasing our commitment to quality and reliability.",
    ],
    url: "https://coolmix.eu/",
    video: { webm: "/images/content/coolmix.WEBM", mp4: "/images/content/coolmix.mp4" },
    metrics: [
      { value: "10+", label: "Years of experience" },
      { value: "Apple", label: "Device specialization" },
      { value: "Europe", label: "Distribution network" },
    ],
  },
];
