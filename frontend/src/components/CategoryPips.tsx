import { CATEGORIES, CATEGORY_META, type Category } from '../types/domain';

interface CategoryPipsProps {
  selected: Category | null;
  onSelect: (category: Category) => void;
}

export function CategoryPips({ selected, onSelect }: CategoryPipsProps) {
  return (
    <div className="category-block">
      <p className="category-label">What kind of situation is this?</p>
      <div className="category-pips">
        {CATEGORIES.map((category) => {
          const meta = CATEGORY_META[category];
          return (
            <button
              key={category}
              className={`pip${selected === category ? ' selected' : ''}`}
              aria-label={meta.label}
              onClick={() => onSelect(category)}
            >
              <span className="pip-icon">{meta.icon}</span>
              <span className="pip-label">{meta.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
