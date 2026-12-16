const MAX_LABEL_LENGTH = 40;
const MAX_URL_LENGTH = 300;

export interface EventLinkFields {
  linkLabel: string;
  linkUrl: string;
}

export function normalizeEventLink(label: unknown, url: unknown): EventLinkFields {
  const linkLabel = typeof label === 'string' ? label.trim() : '';
  const linkUrl = typeof url === 'string' ? url.trim() : '';

  if (!linkLabel && !linkUrl) {
    return { linkLabel: '', linkUrl: '' };
  }

  if (!linkLabel || !linkUrl) {
    throw new Error('Add both a button name and a link, or leave both empty');
  }

  if (linkLabel.length > MAX_LABEL_LENGTH) {
    throw new Error('Button name is too long');
  }

  if (linkUrl.length > MAX_URL_LENGTH || !isAllowedEventUrl(linkUrl)) {
    throw new Error('Button link must start with http://, https://, or /');
  }

  return { linkLabel, linkUrl };
}

function isAllowedEventUrl(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
