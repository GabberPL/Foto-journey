import { PHOTO_CATEGORIES } from '@/sanity/categories';
import { urlFor } from '@/sanity/lib/image';
import type { SanityPhoto } from './types';

export const getPhotoCategories = (category: SanityPhoto['category']): string[] => {
  if (Array.isArray(category)) return category;
  return category ? [category] : [];
};

// Przyjazne adresy kategorii w URL (?kategoria=reportaz); wartość w Sanity zostaje bez zmian
const CATEGORY_SLUGS: Record<string, string> = {
  ADV: 'moto',
  Travel: 'podroze',
  Nature: 'natura',
  Street: 'street',
  Wedding: 'reportaz',
  Sports: 'sport',
};

export const getCategorySlug = (value: string) => CATEGORY_SLUGS[value] ?? value;

/** Parametr z adresu (slug albo stara wartość, np. „Wedding”) → wartość kategorii z Sanity. */
export const resolveCategoryValue = (param: string) => {
  const needle = param.toLowerCase();
  return (
    PHOTO_CATEGORIES.find(
      (category) => category.value.toLowerCase() === needle || getCategorySlug(category.value) === needle,
    )?.value ?? param
  );
};

export const getCategoryTitle = (value: string) =>
  PHOTO_CATEGORIES.find((category) => category.value.toLowerCase() === value.toLowerCase())?.title ?? value;

export const getImageUrl = (image: unknown, width = 1600) => {
  if (!image) return '';
  return urlFor(image as never).width(width).quality(85).auto('format').url();
};

export const formatTripDates = (startDate?: string, endDate?: string) => {
  const format = (value: string) =>
    new Date(value).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
  if (startDate && endDate) {
    const start = format(startDate);
    const end = format(endDate);
    return start === end ? start : `${start} – ${end}`;
  }
  return startDate ? format(startDate) : endDate ? format(endDate) : null;
};
