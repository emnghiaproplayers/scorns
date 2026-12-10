// Tailwind v3 preset, used by NativeWind in apps/mobile. The web app uses theme.css (Tailwind v4).
const colors = require('./colors.json');

module.exports = {
  theme: {
    extend: { colors },
  },
};
