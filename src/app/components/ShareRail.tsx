import { useState } from 'react';
import { Twitter, Linkedin, Check, Link2 } from 'lucide-react';

/** Vertical share controls, designed to sit sticky in the article gutter. */
export function ShareRail({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const shareTwitter = () => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(title);
    window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const shareLinkedIn = () => {
    const url = encodeURIComponent(window.location.href);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank', 'noopener,noreferrer');
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const btn =
    'w-10 h-10 flex items-center justify-center border border-hairline text-ink-muted hover:text-brand hover:border-ink transition-colors';

  return (
    <div className="flex flex-col gap-3">
      <p className="font-mono text-[10px] tracking-[0.15em] uppercase text-ink-faint border-t border-hairline pt-3">
        Share
      </p>
      <div className="flex flex-row gap-3">
        <button onClick={shareTwitter} className={btn} aria-label="Share on Twitter">
          <Twitter size={16} />
        </button>
        <button onClick={shareLinkedIn} className={btn} aria-label="Share on LinkedIn">
          <Linkedin size={16} />
        </button>
        <button onClick={copyLink} className={btn} aria-label="Copy link">
          {copied ? <Check size={16} className="text-brand" /> : <Link2 size={16} />}
        </button>
      </div>
    </div>
  );
}
