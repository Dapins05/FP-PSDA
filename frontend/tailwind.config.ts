import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F6F5F2",
        well: "#F3F2EE",
        hairline: "#ECEAE4",
        coral: "#FF385C",
        "coral-dark": "#E31C5F",
        "coral-soft": "#FFF1F3",
        traveloka: "#FF385C",
        "teal-accent": "#00A699",
        "gold-accent": "#FFB400",
        ink: "#18181B",
        muted: "#71717A",
        surface: "#F5F4F0",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
