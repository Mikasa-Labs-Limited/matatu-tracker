import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        asphalt: { 950: "#050D18", 900: "#071522", 800: "#0D2033", 700: "#18344F", 500: "#6D879F" },
        psv: "#1590FF",
        mist: "#EAF2FA",
        signal: "#E5484D",
        brand: "#00A8FF",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
