import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../../../hooks/useSiteSettings';

const BRAND = "Barry O's Old Market Tavern";

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  const existing = document.head.querySelector(`meta[${attr}="${key}"]`);
  const el = existing instanceof HTMLMetaElement ? existing : document.createElement('meta');

  if (!(existing instanceof HTMLMetaElement)) {
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }

  el.content = content;
}

function SiteDocumentMeta() {
  const { pathname } = useLocation();
  const isPublic = !pathname.startsWith('/admin');
  const { settings } = useSiteSettings();
  const address = settings?.contact.address.trim() ?? '';

  useEffect(() => {
    if (!isPublic || !address) return;

    const title = `${BRAND} | ${address}`;
    const description = `A neighborhood tradition since 1985. Cold pints, live music, and game-day atmosphere. ${address}.`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
  }, [address, isPublic]);

  return null;
}

export default SiteDocumentMeta;
