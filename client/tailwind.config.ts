import type { Config } from "tailwindcss";

// Colours point at the variables in src/index.css, so utilities and the
// hand-written classes always share one palette.
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/{pages,components,context}/**/*.{js,jsx,ts,tsx}", "./src/App.jsx"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Geist", "system-ui", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "monospace"],
      },
      colors: {
        border: "var(--border)",
        background: "var(--bg-primary)",
        foreground: "var(--text-primary)",
        primary: { DEFAULT: "var(--primary)", dark: "var(--primary-dark)", soft: "var(--primary-soft)" },
        muted: { DEFAULT: "var(--bg-dark)", foreground: "var(--text-muted)" },
        success: "var(--success)",
        warning: "var(--warning)",
        danger: "var(--danger)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
