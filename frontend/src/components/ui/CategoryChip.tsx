import type { Category } from '../../api/types';
import { categoryLabels } from '../../lib/categories';
import { cn } from '../../lib/cn';

const categoryClasses: Record<Category, string> = {
  concert: 'bg-concert-soft text-concert',
  conference: 'bg-conference-soft text-conference',
  sports: 'bg-sports-soft text-sports',
  theatre: 'bg-theatre-soft text-theatre',
};

type CategoryChipProps = {
  category: Category;
  className?: string;
};

export function CategoryChip({ category, className }: CategoryChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.08em]',
        categoryClasses[category],
        className,
      )}
    >
      {categoryLabels[category]}
    </span>
  );
}
