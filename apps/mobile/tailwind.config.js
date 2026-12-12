/** @type {import('tailwindcss').Config} */
module.exports = {
  // NativeWind on web throws with the default 'media' strategy when the app sets the colour scheme,
  // and the theme switch has to set it anyway.
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset'), require('@scorns/ui-tokens/tailwind-preset')],
};
