import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Deep navy-charcoal — from logo background (blue-black texture)
        charcoal: {
          50:  '#f4f5f7',
          100: '#e6e8ed',
          200: '#cdd0d9',
          300: '#a4a9b8',
          400: '#747d92',
          500: '#545d74',
          600: '#414960',
          700: '#323849',
          800: '#252a38',
          900: '#1a1d2a',
          950: '#14161f',
        },
        // Same palette aliased as brown for admin pages
        brown: {
          50:  '#f4f5f7',
          100: '#e6e8ed',
          200: '#cdd0d9',
          300: '#a4a9b8',
          400: '#747d92',
          500: '#545d74',
          600: '#414960',
          700: '#323849',
          800: '#252a38',
          900: '#1a1d2a',
          950: '#14161f',
        },
        // Rich champagne gold — from logo text & character
        gold: {
          50:  '#fdf8ec',
          100: '#f8edc9',
          200: '#f1d98e',
          300: '#e8c04e',
          400: '#d4aa50',
          500: '#c9a84c',
          600: '#a07828',
          700: '#7c5a1e',
          800: '#5c4218',
          900: '#3e2e12',
        },
        // Off-white cream text
        cream: {
          50:  '#fefefe',
          100: '#f8f8f5',
          200: '#eeede8',
          300: '#d5d4cc',
          400: '#b0afa6',
          500: '#8a8980',
          600: '#6a6960',
          700: '#525148',
          800: '#383732',
          900: '#222120',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input:  'hsl(var(--input))',
        ring:   'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
      },
      fontFamily: {
        sans:  ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to:   { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to:   { height: '0' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          from: { opacity: '0', transform: 'translateX(-20px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
        marquee: {
          '0%':   { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up':   'accordion-up 0.2s ease-out',
        'fade-in':        'fade-in 0.7s ease-out',
        'slide-in':       'slide-in 0.5s ease-out',
        shimmer:          'shimmer 2s linear infinite',
        marquee:          'marquee 18s linear infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
