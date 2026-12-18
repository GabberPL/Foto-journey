"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getImageUrl } from '@/lib/utils';

type Cover = { _id: string; title: string; image: unknown };

// Nieregularna, „postrzępiona" linia podziału — [x, y] w % (od lewej/góry).
// Desktop: linia biegnie z góry na dół (pionowy skos), mobile: z lewej do prawej (poziomy skos).
const LINE_D: [number, number][] = [[59, 0], [55, 9], [60, 20], [54, 33], [58, 46], [52, 58], [57, 70], [50, 82], [54, 92], [49, 100]];
const LINE_M: [number, number][] = [[0, 60], [12, 57], [22, 62], [35, 54], [47, 58], [60, 49], [72, 52], [85, 43], [100, 40]];

const pts = (line: [number, number][]) => line.map(([x, y]) => `${x}% ${y}%`).join(', ');
const rev = (line: [number, number][]) => [...line].reverse();

// Lewa/górna połowa i prawa/dolna — wspólna linia, więc nie zostaje szczelina
const CLIP = {
  gallery: {
    d: `polygon(0 0, ${pts(LINE_D)}, 0 100%)`,
    m: `polygon(0 0, 100% 0, ${pts(rev(LINE_M))})`,
  },
  trips: {
    d: `polygon(${pts(LINE_D)}, 100% 100%, 100% 0)`,
    m: `polygon(${pts(LINE_M)}, 100% 100%, 0 100%)`,
  },
};

const svgPoints = (line: [number, number][]) => line.map(([x, y]) => `${x},${y}`).join(' ');

const pickRandom = <T,>(items: T[]): T | null =>
  items.length ? items[Math.floor(Math.random() * items.length)] : null;

function Half({
  href,
  label,
  cover,
  clip,
  align,
}: {
  href: string;
  label: string;
  cover: Cover | null;
  clip: { d: string; m: string };
  align: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="group absolute inset-0 bg-zinc-900 [clip-path:var(--cp-m)] md:[clip-path:var(--cp-d)]"
      style={{ '--cp-m': clip.m, '--cp-d': clip.d } as React.CSSProperties}
    >
      {cover && (
        <img
          src={getImageUrl(cover.image, 1400)}
          alt=""
          className="fade-in-soft absolute inset-0 h-full w-full object-cover grayscale-[30%]"
        />
      )}
      {/* Dim 80% → 30% po najechaniu */}
      <span className="absolute inset-0 bg-black opacity-80 transition-opacity duration-500 group-hover:opacity-30 group-active:opacity-30" />
      <span
        className={`absolute text-sm font-semibold uppercase tracking-[0.25em] text-zinc-200 transition-colors duration-300 group-hover:text-[#EAB308] ${align}`}
      >
        {label}
      </span>
    </Link>
  );
}

/**
 * Prostokąt rozcięty nierównym skosem na Galerię i Wyprawy. Boki wykańcza maska
 * z postrzępionym obrysem; w każdej połowie losowe zdjęcie (losowane po zamontowaniu).
 */
export default function HeroSplit({
  galleryImages,
  tripCovers,
}: {
  galleryImages: Cover[];
  tripCovers: Cover[];
}) {
  const [picked, setPicked] = useState<{ gallery: Cover | null; trips: Cover | null }>({ gallery: null, trips: null });

  useEffect(() => {
    setPicked({ gallery: pickRandom(galleryImages), trips: pickRandom(tripCovers) });
  }, [galleryImages, tripCovers]);

  const mask = {
    WebkitMaskImage: 'url(/masks/maska-pedzel.webp)',
    maskImage: 'url(/masks/maska-pedzel.webp)',
    WebkitMaskSize: '100% 100%',
    maskSize: '100% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  } as React.CSSProperties;

  return (
    <div className="relative mx-auto h-full w-full max-w-6xl" style={mask}>
      <Half href="/galeria" label="Galeria" cover={picked.gallery} clip={CLIP.gallery} align="left-[14%] top-[22%] md:top-auto md:bottom-[26%] md:left-[12%]" />
      <Half href="/wyprawy" label="Wyprawy" cover={picked.trips} clip={CLIP.trips} align="right-[14%] bottom-[24%] md:bottom-[26%] md:right-[12%]" />
      {/* Złota, nierówna linia podziału */}
      <svg className="pointer-events-none absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <polyline points={svgPoints(LINE_D)} fill="none" stroke="#EAB308" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg className="pointer-events-none absolute inset-0 h-full w-full md:hidden" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <polyline points={svgPoints(LINE_M)} fill="none" stroke="#EAB308" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
