import { Be_Vietnam_Pro, Playfair_Display } from 'next/font/google';

const heading = Playfair_Display({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-playfair',
});
const body = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  variable: '--font-be-vietnam',
});

export const fontVariables = `${heading.variable} ${body.variable}`;
