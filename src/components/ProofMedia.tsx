const isVideo = (u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u);
export function ProofMedia({ urls }: { urls: string[] }) {
  if (!urls.length) return null;
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      {urls.map((u) => isVideo(u)
        ? <video key={u} src={u} controls preload="metadata" className="aspect-video w-full rounded-xl bg-ink/5" />
        // eslint-disable-next-line @next/next/no-img-element
        : <img key={u} src={u} alt="Distribution proof" loading="lazy" className="aspect-video w-full rounded-xl object-cover" />)}
    </div>
  );
}
