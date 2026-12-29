import type { Language, MenuCategory } from '../types/menu';
import { getText } from '../utils/i18n';

interface CategoryChipsProps {
  categories: MenuCategory[];
  selectedId: string;
  lang: Language;
  onSelect: (categoryId: string) => void;
}

export function CategoryChips({ categories, selectedId, lang, onSelect }: CategoryChipsProps) {
  const t = getText(lang);

  return (
    <nav
      aria-label="Menu categories"
      className="mx-auto flex max-w-3xl gap-2 overflow-x-auto px-4 py-3 no-scrollbar"
    >
      <button
        type="button"
        onClick={() => onSelect('all')}
        className={`min-h-[48px] shrink-0 rounded-full px-5 text-sm font-bold transition active:scale-95 ${
          selectedId === 'all'
            ? 'bg-brand text-white shadow-sm'
            : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
        }`}
      >
        {t.all}
      </button>

      {categories.map((cat) => (
        <button
          key={cat.id}
          type="button"
          onClick={() => onSelect(cat.id)}
          className={`min-h-[48px] shrink-0 rounded-full px-5 text-sm font-bold transition active:scale-95 ${
            selectedId === cat.id
              ? 'bg-brand text-white shadow-sm'
              : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
          }`}
        >
          {cat.name[lang]}
        </button>
      ))}
    </nav>
  );
}
