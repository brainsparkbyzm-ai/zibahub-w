import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F7F5EF",
        ink: "#20231F",
        muted: "#646A60",
        sage: {
          DEFAULT: "#9CAF88",
        },
        tomato: {
          DEFAULT: "#E8412C",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "Times New Roman", "serif"],
        sans: ["var(--font-inter)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        editorial: "0 2px 8px rgba(32, 35, 31, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
