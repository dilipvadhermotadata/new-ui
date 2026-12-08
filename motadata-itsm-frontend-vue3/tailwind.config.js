const colors = {
  white: '#FFFFFF',
  black: '#000000',
  neutral: {
    lightest: 'var(--neutral-lightest)',
    lighter: 'var(--neutral-lighter)',
    light: 'var(--neutral-light)',
    default: 'var(--neutral-darker)',
    dark: 'var(--neutral-dark)',
    darker: 'var(--neutral-darker)',
    darkest: 'var(--neutral-darkest)',
  },
  secondary: {
    green: 'var(--secondary-green)',
    yellow: 'var(--secondary-yellow)',
    orange: 'var(--secondary-orange)',
    red: 'var(--secondary-red)',
    redDark: 'var(--secondary-red-dark)',
  },
  primary: 'var(--primary)',
  'primary-alt': 'var(--primary-alt)',
  'secondary-green': 'var(--secondary-green)',
  'secondary-red': 'var(--secondary-red)',
  'steps-neutral-lightest': 'var(--steps-neutral-lightest)',
  'steps-neutral-lighter': 'var(--steps-neutral-lighter)',
}

export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  safelist: [
    'bg-secondary-green',
    'bg-secondary-red', 
    'bg-steps-neutral-lightest',
    'bg-primary',
  ],
  darkMode: "class", // ✅ Ensure it's "class", not "media"
  theme: {
    borderRadius: {
      default: "8px", // 👈 This overrides the default "rounded" value
    },
     colors: {
      ...colors,
    },
  },
  plugins: [],
};
