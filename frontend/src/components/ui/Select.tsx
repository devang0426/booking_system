import { Check, ChevronDown } from 'lucide-react';
import { Select as RadixSelect } from 'radix-ui';
import { useId } from 'react';

import { cn } from '../../lib/cn';
import { Field } from './Field';
import { describedBy, fieldClasses } from './field-styles';

export type SelectOption<T extends string> = { value: T; label: string };

type SelectProps<T extends string> = {
  label: string;
  options: SelectOption<T>[];
  value: T | undefined;
  onValueChange: (value: T) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  name?: string;
  disabled?: boolean;
};

/** A radix Select styled like Input, with its label above and its error below. */
export function Select<T extends string>({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  error,
  hint,
  name,
  disabled,
}: SelectProps<T>) {
  const id = useId();

  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <RadixSelect.Root
        value={value}
        onValueChange={(next) => onValueChange(next as T)}
        name={name}
        disabled={disabled}
      >
        <RadixSelect.Trigger
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(fieldClasses, 'flex items-center justify-between text-left')}
        >
          <RadixSelect.Value placeholder={placeholder} />
          <RadixSelect.Icon>
            <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden />
          </RadixSelect.Icon>
        </RadixSelect.Trigger>

        <RadixSelect.Portal>
          <RadixSelect.Content
            position="popper"
            sideOffset={4}
            className="z-50 max-h-72 min-w-(--radix-select-trigger-width) overflow-hidden rounded-md border border-line bg-paper-raised shadow-[0_12px_24px_-16px_rgb(26_26_26/0.35)]"
          >
            <RadixSelect.Viewport className="p-1">
              {options.map((option) => (
                <RadixSelect.Item
                  key={option.value}
                  value={option.value}
                  className="relative flex h-9 cursor-pointer items-center rounded-sm pr-3 pl-8 text-ink outline-none select-none data-highlighted:bg-paper-sunken"
                >
                  <RadixSelect.ItemIndicator className="absolute left-2">
                    <Check className="h-4 w-4" aria-hidden />
                  </RadixSelect.ItemIndicator>
                  <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                </RadixSelect.Item>
              ))}
            </RadixSelect.Viewport>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
    </Field>
  );
}
