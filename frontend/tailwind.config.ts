import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1.5rem",
      },
      screens: {
        "2xl": "1120px",
      },
    },
    extend: {
      colors: {
        background: "#F7F8FA",
        surface: "#FFFFFF",
        "table-header": "#F5F7FA",
        foreground: "#191B23",
        secondary: "#667085",
        border: "#E5E7EB",
        primary: {
          DEFAULT: "#7651C8",
          soft: "#F3EFFB",
          border: "#D9C9F1",
          hover: "#6341B0",
          active: "#5C36A8",
        },
        success: {
          DEFAULT: "#16845B",
          soft: "#E8F5EF",
          border: "#B6DFCB",
          hover: "#127451",
          active: "#0E5E42",
        },
        warning: {
          DEFAULT: "#B7791F",
          soft: "#FBF3E4",
          border: "#E7CD97",
          hover: "#9F6919",
          active: "#885915",
        },
        error: {
          DEFAULT: "#D92D20",
          soft: "#FDECEA",
          border: "#F3BDBA",
          hover: "#B82317",
          active: "#9E1E14",
        },
        info: {
          DEFAULT: "#1570EF",
          soft: "#EAF1FE",
          border: "#BBD3FB",
          hover: "#1260D6",
          active: "#1054BB",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "system-ui",
          "-apple-system",
          '"Segoe UI"',
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
      },
      borderRadius: {
        DEFAULT: "8px",
        control: "8px",
        card: "8px",
        dialog: "8px",
        pill: "9999px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
