import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: { ink: "#060606", bone: "#ece7dd", ash: "#9b968c", ember: "#e8a25c", coolmix: "#2f7bf0", gsm: "#a583ff" },
    fontFamily: { sans: ["var(--font-sans)"], mono: ["var(--font-mono)"], display: ["var(--font-instrument)", "serif"], caption: ["var(--font-cinzel)", "serif"] },
  } },
  plugins: [],
} satisfies Config;
