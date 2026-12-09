'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24">
      <h1 className="text-5xl font-semibold">Something went wrong</h1>
      <p className="mt-4 text-lg text-slate-warm">This page could not be loaded. Your donation cart is safe. Please try again.</p>
      <button className="btn-primary mt-8" onClick={reset}>Try again</button>
    </div>
  );
}
