import { Fragment, ReactNode } from 'react';
import { Link } from 'react-router-dom';

const URL_PATTERN =
  /(?<![\w@./])(?:https?:\/\/[^\s]+|www\.[^\s]+|barryostavern\.com(?:\/[^\s]*)?)/gi;

function trimTrailingPunctuation(url: string): { href: string; trailing: string } {
  const match = url.match(/^(.*?)([),.!?;:]+)$/);
  if (!match) return { href: url, trailing: '' };
  return { href: match[1], trailing: match[2] };
}

function withProtocol(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

function internalPath(url: string): string | null {
  if (url.startsWith('/') && !url.startsWith('//')) return url;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'barryostavern.com' || host === 'localhost') {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    return null;
  }

  return null;
}

export interface EventDescriptionProps {
  value?: string;
  className?: string;
}

function EventDescription({ value, className }: EventDescriptionProps) {
  if (!value?.trim()) return null;

  const nodes: ReactNode[] = [];
  const pattern = new RegExp(URL_PATTERN);
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(value))) {
    if (match.index > lastIndex) {
      nodes.push(value.slice(lastIndex, match.index));
    }

    const { href, trailing } = trimTrailingPunctuation(match[0]);
    const absolute = withProtocol(href);
    const path = internalPath(absolute);
    const linkKey = key;
    key += 1;

    nodes.push(
      path ? (
        <Link key={linkKey} to={path} className="eventTextLink">
          {href}
        </Link>
      ) : (
        <a key={linkKey} href={absolute} className="eventTextLink" target="_blank" rel="noopener noreferrer">
          {href}
        </a>
      )
    );

    if (trailing) nodes.push(trailing);
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < value.length) {
    nodes.push(value.slice(lastIndex));
  }

  return (
    <p className={className}>
      {nodes.map((node, index) => (
        <Fragment key={index}>{node}</Fragment>
      ))}
    </p>
  );
}

export interface EventActionProps {
  label?: string;
  url?: string;
  className?: string;
}

function EventAction({ label, url, className }: EventActionProps) {
  const text = label?.trim();
  const href = url?.trim();
  if (!text || !href) return null;

  const path = internalPath(href);
  const classNames = className ? `btn btn-green ${className}` : 'btn btn-green';

  if (path) {
    return (
      <Link to={path} className={classNames}>
        {text}
      </Link>
    );
  }

  return (
    <a href={href} className={classNames} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  );
}

export { EventAction, EventDescription };
