import type { Config } from "tailwindcss";

/**
 * KiraDesk AI theme — Material 3 inspired enterprise look.
 * - `brand`: blue primary ramp (main #2563eb, deep #004ac6). Constant across themes.
 * - `ink`: MD3 blue-tinted neutral scale via CSS vars. Reversed in dark mode so
 *   existing utility usage keeps working (ink-50 = darkest surface in dark).
 * - `paper`: elevated surface (white in light, raised charcoal-blue in dark).
 * - `tertiary`: green accent for positive/success metrics.
 */
const withVar = (name: string) => `rgb(var(${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/features/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef3ff",
          100: "#dbe4ff",
          200: "#b4c5ff",
          300: "#8aa9ff",
          400: "#5285f6",
          500: "#2563eb",
          600: "#1152d8",
          700: "#004ac6",
          800: "#003ea8",
          900: "#002a75",
          950: "#001b4d",
        },
        tertiary: {
          50: "#e6fbef",
          100: "#bdffdb",
          400: "#4edea3",
          500: "#12a150",
          600: "#007d55",
          700: "#006242",
        },
        "ai-cyan": "#00f0ff",
        "ai-violet": "#8a2be2",
        paper: withVar("--paper"),
        ink: {
          50: withVar("--ink-50"),
          100: withVar("--ink-100"),
          200: withVar("--ink-200"),
          300: withVar("--ink-300"),
          400: withVar("--ink-400"),
          500: withVar("--ink-500"),
          600: withVar("--ink-600"),
          700: withVar("--ink-700"),
          800: withVar("--ink-800"),
          900: withVar("--ink-900"),
          950: withVar("--ink-950"),
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        // Crisper, enterprise-grade corners (MD3 / Linear vibe)
        lg: "0.5rem",
        xl: "0.5rem",
        "2xl": "0.625rem",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(11, 28, 48, 0.04), 0 1px 3px 0 rgba(11, 28, 48, 0.05)",
        pop: "0 12px 32px -8px rgba(11, 28, 48, 0.18)",
        glow: "0 0 0 3px rgba(37, 99, 235, 0.14)",
        ambient: "0 4px 12px rgba(11, 28, 48, 0.05)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-down": {
          "0%": { opacity: "0", transform: "translateY(-8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.4" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        "bounce-dot": {
          "0%, 80%, 100%": { transform: "scale(0.6)", opacity: "0.4" },
          "40%": { transform: "scale(1)", opacity: "1" },
        },
        "grow-x": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.5", transform: "scale(1.5)" },
        },
        "orb-drift": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(20px, -30px) scale(1.08)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.22s ease-out",
        "scale-in": "scale-in 0.18s ease-out",
        "slide-up": "slide-up 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
        "slide-down": "slide-down 0.2s ease-out",
        "pulse-soft": "pulse-soft 1.2s ease-in-out infinite",
        "pulse-dot": "pulse-dot 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "orb-drift": "orb-drift 14s ease-in-out infinite",
        shimmer: "shimmer 1.5s infinite",
        float: "float 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
