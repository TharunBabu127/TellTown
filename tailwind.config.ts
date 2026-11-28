import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F6F2",
        surface: "#FFFFFF",
        "border-civic": "#E5E2DA",
        "ink-primary": "#121417",
        "ink-secondary": "#525866",
        "hazard-red": "#D9381E",
        "hazard-amber": "#D97706",
        "civic-teal": "#0F766E",
        "dispatch-blue": "#1D4ED8",
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      transitionTimingFunction: {
        civic: "cubic-bezier(0.2, 0, 0, 1)",
      },
      keyframes: {
        "pulse-ring": {
          "0%": { transform: "scale(0.95)", opacity: "0.7" },
          "70%": { transform: "scale(1.38)", opacity: "0" },
          "100%": { transform: "scale(1.38)", opacity: "0" },
        },
        "pulse-ring-delay": {
          "0%": { transform: "scale(0.95)", opacity: "0.5" },
          "70%": { transform: "scale(1.58)", opacity: "0" },
          "100%": { transform: "scale(1.58)", opacity: "0" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 1.8s cubic-bezier(0.2, 0, 0, 1) infinite",
        "pulse-ring-delay":
          "pulse-ring-delay 1.8s cubic-bezier(0.2, 0, 0, 1) 0.55s infinite",
      },
    },
  },
  plugins: [],
};

export default config;
