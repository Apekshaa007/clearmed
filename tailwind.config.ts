import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Osler-inspired primary healthcare palette
        ivory: {
          DEFAULT: "#F7F7F1",
          light: "#FDFDFB",
          dark: "#EFEFE8",
          border: "#E4E4DC",
        },
        sage: {
          light: "#EDF4EE",
          DEFAULT: "#DCE9DF",
          dark: "#C2D7C7",
          border: "#B2CCB8",
        },
        forest: {
          light: "#5A8B70",
          DEFAULT: "#47765D",
          dark: "#375D49",
          deep: "#283B33",
        },
        deep: {
          DEFAULT: "#283B33",
          light: "#395247",
          dark: "#1B2822",
        },
        warm: {
          DEFAULT: "#C86D51",
          light: "#EAD5CE",
          dark: "#A6543B",
          beige: "#E8E4D9",
        },
        teal: {
          DEFAULT: "#3D6B68",
          light: "#5B8E8B",
          dark: "#2A4B48",
        },
        gold: {
          DEFAULT: "#B8973E",
          light: "#EFE2BE",
          dark: "#8F742B",
        },
        // Existing tokens preserved for 100% backward compatibility
        accent: {
          DEFAULT: "var(--accent, #47765D)",
          lt: "var(--accent-lt, #52b788)",
          sage: "var(--accent-sage, #DCE9DF)",
          warm: "var(--accent-warm, #C86D51)",
          gold: "var(--accent-gold, #B8973E)",
        },
        "bg-dark": "var(--bg-dark, #1E2D27)",
        border: "hsl(var(--border, 140 10% 90%))",
        input: "hsl(var(--input, 140 10% 90%))",
        ring: "hsl(var(--ring, 153 40% 30%))",
        background: "hsl(var(--background, 60 14% 96%))",
        foreground: "hsl(var(--foreground, 156 19% 19%))",
        primary: {
          DEFAULT: "#47765D",
          foreground: "#ffffff",
          hover: "#375D49",
          deep: "#283B33",
        },
        secondary: {
          DEFAULT: "#DCE9DF",
          foreground: "#283B33",
        },
        muted: {
          DEFAULT: "#EFEFE8",
          foreground: "#5A6E64",
        },
        card: {
          DEFAULT: "#FDFDFB",
          foreground: "#283B33",
        },
      },
      fontFamily: {
        display: ["var(--font-playfair)", "serif"],
        sans: ["var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        subtle: "0 1px 2px rgba(40, 59, 51, 0.04), 0 2px 6px rgba(40, 59, 51, 0.03)",
        card: "0 1px 3px rgba(40, 59, 51, 0.04), 0 8px 24px rgba(40, 59, 51, 0.03)",
        hover: "0 4px 12px rgba(40, 59, 51, 0.06), 0 16px 32px rgba(40, 59, 51, 0.04)",
      },
      borderRadius: {
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
        full: "9999px",
      },
      keyframes: {
        "pulse-subtle": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.85", transform: "scale(1.03)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      animation: {
        "pulse-subtle": "pulse-subtle 3s ease-in-out infinite",
        float: "float 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
