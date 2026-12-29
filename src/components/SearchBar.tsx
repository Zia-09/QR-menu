import { Search, X } from 'lucide-react';
import type { Language } from '../types/menu';
import { getText } from '../utils/i18n';

interface SearchBarProps {
  value: string;
  lang: Language;
  onChange: (next: string) => void;
}

export function SearchBar({ value, lang, onChange }: SearchBarProps) {
  const t = getText(lang);

  return (
    <div className="mx-auto max-w-3xl px-4 pt-3">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute start-4 h-5 w-5 text-stone-400" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          className="min-h-[48px] w-full rounded-2xl border border-stone-200 bg-white pe-12 ps-12 text-base text-stone-900 placeholder:text-stone-400 shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={t.clearSearch}
            className="absolute end-1 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
