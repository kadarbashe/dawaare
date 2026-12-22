export const THEME_KEY = "theme";

/**
 * Runs before the first paint so a dark-theme user never sees a white flash.
 * It is inlined in the root layout, which is why it is a string.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"light";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
