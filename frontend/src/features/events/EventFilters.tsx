import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { CATEGORIES, type Category } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { categoryLabels } from '../../lib/categories';
import { cn } from '../../lib/cn';
import {
  type EventFilters as Filters,
  hasFilters,
  toSearchParams,
  validateFilters,
} from './filters';

const TYPING_PAUSE_MS = 300;

type EventFiltersProps = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  className?: string;
};

/** Two filter sets are the same search if they write the same URL query. */
function sameSearch(first: Filters, second: Filters): boolean {
  return toSearchParams(first).toString() === toSearchParams(second).toString();
}

const chipClasses = cn(
  'h-9 rounded-md border px-3 text-sm font-semibold transition-colors',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
  'border-line bg-paper-raised text-ink-muted hover:text-ink',
  'aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper-raised',
);

/**
 * Name, venue, category, dates and prices. Text fields reach `onChange` once typing pauses;
 * chips and dates at once. Invalid values show an error and are not sent.
 */
export function EventFilters({ filters, onChange, className }: EventFiltersProps) {
  const [draft, setDraft] = useState(filters);
  const [sent, setSent] = useState(filters);
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The URL changed without us (Clear filters, back button): show what it says now.
  if (!sameSearch(filters, sent)) {
    setSent(filters);
    setDraft(filters);
  }

  useEffect(() => () => clearTimeout(typingTimer.current), []);

  const errors = validateFilters(draft);

  function send(next: Filters) {
    clearTimeout(typingTimer.current);
    if (Object.keys(validateFilters(next)).length > 0) {
      return;
    }
    setSent(next);
    onChange(next);
  }

  function update(patch: Partial<Filters>, { afterTyping = false } = {}) {
    const next = { ...draft, ...patch };
    setDraft(next);

    if (afterTyping) {
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => send(next), TYPING_PAUSE_MS);
    } else {
      send(next);
    }
  }

  function chooseCategory(category: Category | undefined) {
    update({ category });
  }

  function clearAll() {
    setDraft({});
    send({});
  }

  return (
    <div className={cn('space-y-4', className)}>
      <div className="grid gap-4 md:grid-cols-4">
        <Input
          label="Search events"
          type="search"
          placeholder="Event name"
          maxLength={100}
          value={draft.name ?? ''}
          onChange={(event) => update({ name: event.target.value }, { afterTyping: true })}
          className="bg-paper-raised"
          containerClassName="md:col-span-2"
        />
        <Input
          label="Venue"
          placeholder="Any venue"
          maxLength={100}
          value={draft.venue ?? ''}
          onChange={(event) => update({ venue: event.target.value }, { afterTyping: true })}
          className="bg-paper-raised"
          containerClassName="md:col-span-2"
        />
        <Input
          label="From"
          type="date"
          value={draft.from ?? ''}
          onChange={(event) => update({ from: event.target.value })}
          className="bg-paper-raised"
        />
        <Input
          label="To"
          type="date"
          value={draft.to ?? ''}
          min={draft.from}
          error={errors.to}
          onChange={(event) => update({ to: event.target.value })}
          className="bg-paper-raised"
        />
        <Input
          label="Min price (₹)"
          inputMode="decimal"
          placeholder="0"
          value={draft.minPrice ?? ''}
          error={errors.minPrice}
          onChange={(event) => update({ minPrice: event.target.value }, { afterTyping: true })}
          className="bg-paper-raised"
        />
        <Input
          label="Max price (₹)"
          inputMode="decimal"
          placeholder="Any"
          value={draft.maxPrice ?? ''}
          error={errors.maxPrice}
          onChange={(event) => update({ maxPrice: event.target.value }, { afterTyping: true })}
          className="bg-paper-raised"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
          <button
            type="button"
            className={chipClasses}
            aria-pressed={!draft.category}
            onClick={() => chooseCategory(undefined)}
          >
            All
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className={chipClasses}
              aria-pressed={draft.category === category}
              onClick={() => chooseCategory(category)}
            >
              {categoryLabels[category]}
            </button>
          ))}
        </div>

        {hasFilters(draft) && (
          <Button variant="ghost" className="h-9 px-3" onClick={clearAll}>
            <X className="h-4 w-4" aria-hidden />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
