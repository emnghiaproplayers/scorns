export type Theme = 'light' | 'dark';

const KEY = 'scorns-theme';

/** The saved choice, otherwise what the device prefers. */
export function preferredTheme(): Theme {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked; the device setting still applies.
  }
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // The page still switches; it just will not be remembered.
  }
  applyTheme(theme);
}

/** Runs while the page is being parsed, so a dark page never flashes light first. */
export const themeScript = `(function(){var t;try{t=localStorage.getItem('${KEY}')}catch(e){}if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t})()`;

/** Calls `onTheme` with the theme on the page now and every time the switch changes it. */
export function watchTheme(onTheme: (theme: Theme) => void): () => void {
  const root = document.documentElement;
  const read = () => onTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  const observer = new MutationObserver(read);
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  read();
  return () => observer.disconnect();
}
