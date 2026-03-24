/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#1A1A1A",
          primaryAlt: "#2C2C2C",
          accent: "#B86F2C",
          accentSoft: "#C4A27A",
          accentNature: "#7C9A7A",
          accentNight: "#1F3A3F",
          success: "#2E7D57",
          error: "#B2402F",
          background: "#F5F5F2",
          border: "#D8D4CC",
          text: "#1A1A1A",
          muted: "#3A3A3A",
        },
      },
      maxWidth: {
        app: "480px",
      },
      boxShadow: {
        card: "0 4px 6px rgba(0, 0, 0, 0.1)",
      },
      borderRadius: {
        card: "12px",
      },
    },
  },
  plugins: [],
};

