import React from 'react';

interface BrandHeadingTextProps {
  text: string;
}

const PURSE_TIME_RE = /(\bPurse\s+)(TIME\b)/gi;

/**
 * Renders a script heading while keeping the "TIME" word of "Purse TIME"
 * in the normal serif font (`Newsreader`), matching the Purse TIME logo.
 */
export const BrandHeadingText: React.FC<BrandHeadingTextProps> = ({ text }) => {
  if (!PURSE_TIME_RE.test(text)) {
    return <>{text}</>;
  }

  PURSE_TIME_RE.lastIndex = 0;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = PURSE_TIME_RE.exec(text)) !== null) {
    const start = match.index;
    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }
    parts.push(match[1]);
    parts.push(
      <span
        key={start}
        className="font-serif text-[0.58em] font-normal tracking-[0.06em]"
      >
        {match[2]}
      </span>
    );
    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
};
