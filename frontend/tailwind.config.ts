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
        brand: {
          DEFAULT: '#0693A4',
          secondary: '#67C2C3',
          light: '#9ADAE3',
          pale: '#B6E8E6',
        },
        surface: '#F9F9F9',
        positive: '#43B30F',
        confirm: '#51B747',
        danger: '#E43737',
        warning: '#FFD83A',
        neutral: '#404040',
      },
      fontSize: {
        'page-title': ['24px', '32px'],
        'section-title': ['18px', '26px'],
        body: ['14px', '20px'],
        supporting: ['12px', '18px'],
      },
      boxShadow: {
        card: '0 2px 20px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
};
export default config;
