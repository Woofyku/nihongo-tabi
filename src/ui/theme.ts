import type { Theme } from '../domain/progress';

/** Une feuille et ses polices par thème, demandées seulement par ceux qui le choisissent. */
const SHEETS: Record<Exclude<Theme, 'base'>, () => Promise<unknown>> = { indigo: () => import('../themes/indigo.css'), cafe: () => import('../themes/cafe.css') };
/** Les feuilles qui n'ont pas pu se charger : Vite ne les redemanderait pas. */
const lost = new Map<Theme, string>();
let wanted: Theme = 'base';

function again(href: string): Promise<void> {
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = href;
  return new Promise((ok, no) => {
    link.onload = () => ok(); link.onerror = () => { link.remove(); no(new Error(href)); };
    document.head.append(link);
  });
}

/** Habille la page. Faux si le thème n'a pas pu se charger : elle garde alors celui qu'elle avait. */
export async function wear(theme: Theme): Promise<boolean> {
  wanted = theme;
  if (theme !== 'base') {
    const href = lost.get(theme);
    try { await (href ? again(href) : SHEETS[theme]()); lost.delete(theme); } catch {
      const link = document.querySelector<HTMLLinkElement>(`link[href*="/${theme}-"]`);
      if (link) { lost.set(theme, link.href); link.remove(); }
      return false;
    }
  }
  if (wanted === theme) document.documentElement.dataset['theme'] = theme; // sinon, un autre a été choisi entre-temps
  return true;
}
