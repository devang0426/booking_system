import { type ComponentProps, useId } from 'react';

import { cn } from '../../lib/cn';
import { Field } from './Field';
import { describedBy, fieldClasses } from './field-styles';

type InputProps = ComponentProps<'input'> & {
  label: string;
  error?: string;
  hint?: string;
  /** Classes for the wrapper holding the label, input and error, e.g. a grid span. */
  containerClassName?: string;
};

/** A text input with its label above and its error (or hint) below. */
export function Input({
  label,
  error,
  hint,
  id,
  className,
  containerClassName,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <Field id={inputId} label={label} error={error} hint={hint} className={containerClassName}>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, error, hint)}
        className={cn(fieldClasses, className)}
        {...props}
      />
    </Field>
  );
}
