"use client";

import { useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import PhotoGrid from './photo-grid';
import { PHOTO_CATEGORIES } from '@/sanity/categories';
import { normalizeCountryName } from '@/lib/map-data';
import { getCategorySlug, getPhotoCategories, resolveCategoryValue } from '@/lib/utils';
import type { SanityPhoto } from '@/lib/types';

const FILTER_TABS = [{ title: 'Wszystkie', value: 'all' }, ...PHOTO_CATEGORIES];

export default function GalleryExplorer({ photos }: { photos: SanityPhoto[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const categoryParam = searchParams.get('kategoria');
  const activeCategory = categoryParam ? resolveCategoryValue(categoryParam) : 'all';
  const activeCountry = searchParams.get('kraj');
  const activeSubcategory = searchParams.get('podkategoria');

  const setFilters = (category: string, country: string | null, subcategory: string | null = null) => {
    const params = new URLSearchParams();
    if (category !== 'all') params.set('kategoria', getCategorySlug(category));
    if (country) params.set('kraj', country);
    if (subcategory && category !== 'all') params.set('podkategoria', subcategory);
    const query = params.toString();
    router.replace(query ? `/galeria?${query}` : '/galeria', { scroll: false });
  };

  const countries = useMemo(() => {
    const unique = new Set(photos.map((photo) => photo.country?.trim()).filter(Boolean) as string[]);
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'pl'));
  }, [photos]);

  const inActiveCategory = (photo: SanityPhoto) =>
    activeCategory === 'all'
      ? true
      : getPhotoCategories(photo.category).some((category) => category.toLowerCase() === activeCategory.toLowerCase());

  // Podkategorie dostępne w wybranej kategorii (np. „Ślub Kuby” w Reportażach)
  const subcategories = (() => {
    if (activeCategory === 'all') return [];
    const unique = new Set(
      photos
        .filter((photo) =>
          getPhotoCategories(photo.category).some((category) => category.toLowerCase() === activeCategory.toLowerCase()),
        )
        .map((photo) => photo.subcategory?.trim())
        .filter(Boolean) as string[],
    );
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'pl'));
  })();

  const filteredPhotos = photos.filter((photo) => {
    const matchesCategory = inActiveCategory(photo);
    const matchesSubcategory = !activeSubcategory || activeCategory === 'all'
      ? true
      : photo.subcategory?.trim() === activeSubcategory;
    const matchesCountry = !activeCountry
      ? true
      : normalizeCountryName(photo.country) === normalizeCountryName(activeCountry);
    return matchesCategory && matchesSubcategory && matchesCountry;
  });

  return (
    <div>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
        {/* Kategorie */}
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map(({ title, value }) => {
            const isActive = activeCategory === value;
            return (
              <button
                key={value}
                onClick={() => setFilters(value, activeCountry)}
                className={`px-4 py-2 rounded-full text-sm transition-colors border ${
                  isActive
                    ? 'bg-white text-black border-white font-medium'
                    : 'bg-zinc-900/50 text-zinc-400 border-zinc-800 hover:border-zinc-600'
                }`}
              >
                {title}
              </button>
            );
          })}
        </div>

        {/* Kraj */}
        <div className="flex items-center gap-2">
          <select
            value={activeCountry ?? ''}
            onChange={(e) => setFilters(activeCategory, e.target.value || null, activeSubcategory)}
            className="rounded-full border border-zinc-800 bg-zinc-900/70 px-4 py-2 text-sm text-zinc-300 outline-none transition hover:border-zinc-600 focus:border-[#EAB308]"
            aria-label="Filtruj po kraju"
          >
            <option value="">Wszystkie kraje</option>
            {countries.map((country) => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>
          {activeCountry ? (
            <button
              onClick={() => setFilters(activeCategory, null, activeSubcategory)}
              className="flex items-center gap-1.5 rounded-full border border-[#EAB308]/40 bg-[#EAB308]/10 px-3 py-2 text-sm text-[#EAB308] transition hover:border-[#EAB308]"
            >
              {activeCountry} <X size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {subcategories.length > 0 ? (
        <div className="flex flex-wrap gap-2 mb-10 -mt-4" aria-label="Podkategorie">
          {[{ title: 'Wszystko', value: '' }, ...subcategories.map((name) => ({ title: name, value: name }))].map(
            ({ title, value }) => {
              const isActive = (activeSubcategory ?? '') === value;
              return (
                <button
                  key={value || 'all'}
                  onClick={() => setFilters(activeCategory, activeCountry, value || null)}
                  className={`px-3 py-1.5 rounded-full text-xs transition-colors border ${
                    isActive
                      ? 'bg-[#EAB308]/10 text-[#EAB308] border-[#EAB308]/60 font-medium'
                      : 'bg-zinc-900/50 text-zinc-400 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  {title}
                </button>
              );
            },
          )}
        </div>
      ) : null}

      <p className="mb-8 text-sm text-zinc-500">
        {filteredPhotos.length === photos.length
          ? `${photos.length} kadrów w archiwum`
          : `${filteredPhotos.length} z ${photos.length} kadrów`}
      </p>

      <PhotoGrid
        photos={filteredPhotos}
        initialCount={24}
        emptyMessage="Brak zdjęć dla wybranych filtrów."
      />
    </div>
  );
}
