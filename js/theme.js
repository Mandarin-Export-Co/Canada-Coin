let choice = 'system';
try { choice = localStorage.getItem('cc-theme') || 'system'; } catch { /* sin almacenamiento */ }
const media = matchMedia('(prefers-color-scheme: dark)');
export const isDark = () => (choice === 'system' ? media.matches : choice === 'dark');
export const themeChoice = () => choice;
const apply = () => { document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'; };
export function setTheme(next) { choice = next; try { localStorage.setItem('cc-theme', next); } catch { /* sin almacenamiento */ } apply(); }
media.addEventListener('change', apply); apply();
