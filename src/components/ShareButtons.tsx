'use client';
import { useState } from 'react';

export function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => location.href.split('#')[0];
  return (
    <div className="flex flex-wrap gap-3">
      <button className="btn-quiet" onClick={async () => { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>{copied ? 'Link copied' : 'Copy link'}</button>
      <a className="btn-quiet" target="_blank" rel="noopener noreferrer" onClick={(e) => { e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`; }} href="https://wa.me/">Share on WhatsApp</a>
    </div>
  );
}
