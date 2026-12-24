const KEY = 'scorns-splash';

/**
 * Runs while the page is being parsed: the opening is shown once per visit, and not at all to people
 * who asked their device for less motion.
 */
export const splashScript = `(function(){try{if(sessionStorage.getItem('${KEY}'))return;sessionStorage.setItem('${KEY}','1')}catch(e){return}if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.splash='on'}})()`;
