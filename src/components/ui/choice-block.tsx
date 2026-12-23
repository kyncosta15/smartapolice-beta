import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChoiceBlockProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  id?: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Opção de seleção em bloco: a área inteira é clicável, com marcação circular. */
export function ChoiceBlock({ checked: controlled, defaultChecked = false, onCheckedChange, id, disabled, className, children }: ChoiceBlockProps) {
  const [internal, setInternal] = React.useState(defaultChecked);
  const checked = controlled ?? internal;
  return (
    <label
      className={cn(
        'flex cursor-pointer select-none items-start gap-3 rounded-lg border p-3 transition-colors motion-reduce:transition-none',
        'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
        checked ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-muted/50',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <input
        id={id}
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => {
          setInternal(e.target.checked);
          onCheckedChange?.(e.target.checked);
        }}
      />
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none',
          checked ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40 bg-background',
        )}
      >
        {checked && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1 text-sm leading-snug text-foreground">{children}</span>
    </label>
  );
}
