import { useEffect, useState } from 'react';

const PALETTES: Array<[string, string, string]> = [
  ['#e6b78e', '#c25a31', '#f9ecdf'],
  ['#d3bc9c', '#843625', '#fdf3d7'],
  ['#eeb947', '#a24227', '#fdf8f3'],
  ['#da9262', '#6d2f22', '#f9ecdf'],
  ['#c09c74', '#a24227', '#f4cf75'],
  ['#e6b78e', '#82553c', '#f9e3a9'],
];

function hashCode(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function ProductArtwork({
  seed,
  name,
  imageUrl,
}: {
  seed: string;
  name: string;
  imageUrl?: string | null;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const cleanUrl = imageUrl?.trim();
  if (cleanUrl && !failed) {
    return (
      <img
        src={cleanUrl}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    );
  }

  const [from, to, glow] = PALETTES[hashCode(seed) % PALETTES.length];
  const initial = name.match(/\p{L}/u)?.[0].toUpperCase() ?? 'ॐ';
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{ background: `linear-gradient(145deg, ${from} 0%, ${to} 100%)` }}
      aria-label={name}
      role="img"
    >
      <div
        className="absolute -right-8 -top-8 h-40 w-40 rounded-full opacity-25"
        style={{ background: glow }}
      />
      <div
        className="absolute -bottom-10 -left-10 h-44 w-44 rounded-full opacity-20"
        style={{ background: glow }}
      />
      <span
        className="font-display text-6xl drop-shadow-md"
        style={{ color: glow }}
      >
        {initial}
      </span>
      <span className="absolute bottom-3 w-full text-center text-[10px] font-bold uppercase tracking-[0.2em] opacity-60" style={{ color: glow }}>
        Handmade in Clay
      </span>
    </div>
  );
}

export function CategoryArtwork({ seed, label }: { seed: string; label: string }) {
  const [from, to, glow] = PALETTES[hashCode(seed + 'cat') % PALETTES.length];
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{ background: `linear-gradient(160deg, ${from} 0%, ${to} 100%)` }}
      role="img"
      aria-label={label}
    >
      <div className="absolute -left-6 -top-6 h-28 w-28 rounded-full opacity-25" style={{ background: glow }} />
      <div className="absolute -bottom-8 -right-4 h-32 w-32 rounded-full opacity-15" style={{ background: glow }} />
      <span className="font-display text-3xl" style={{ color: glow }}>
        {label.split(' ')[0]}
      </span>
    </div>
  );
}
