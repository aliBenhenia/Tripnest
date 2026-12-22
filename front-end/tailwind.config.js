/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      colors: {
        // Tripnest palette: warm clay on sand, with deep ink and a teal accent.
        // "blue" and "purple/indigo" are remapped so every older screen follows the new look.
        ink: { DEFAULT: "#1B1A17" },
        sand: { 50: "#FBF7F0", 100: "#F5EEE2", 200: "#EADFCC", 300: "#D9C8AC" },
        blue: { 50: "#FDF4EF", 100: "#FBE4D8", 200: "#F6C6AE", 300: "#EFA27F", 400: "#E77B51", 500: "#DC5F33", 600: "#C24A22", 700: "#9E3B1C", 800: "#7E321C", 900: "#682B1A", 950: "#3A160C" },
        purple: { 50: "#EEF8F7", 100: "#D4EEEC", 200: "#ACDDD9", 300: "#79C4BF", 400: "#4BA6A1", 500: "#2F8A86", 600: "#236F6D", 700: "#1F5A59", 800: "#1C4948", 900: "#1A3D3D", 950: "#0D2222" },
        indigo: { 50: "#EEF8F7", 100: "#D4EEEC", 200: "#ACDDD9", 300: "#79C4BF", 400: "#4BA6A1", 500: "#2F8A86", 600: "#236F6D", 700: "#1F5A59", 800: "#1C4948", 900: "#1A3D3D", 950: "#0D2222" },
        teal: { 50: "#EEF8F7", 100: "#D4EEEC", 500: "#2F8A86", 600: "#236F6D", 700: "#1F5A59" },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}

