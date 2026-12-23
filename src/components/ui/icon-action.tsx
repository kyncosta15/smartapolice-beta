import * as React from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { BrandIcon } from '@/components/ui/brand-icon';
import { cn } from '@/lib/utils';

interface IconActionProps extends Omit<ButtonProps, 'children'> {
  icon: 'show' | 'edit' | 'delete';
  /** Texto lido por leitores de tela e exibido ao passar o mouse. */
  label: string;
}

/** Botão só com ícone (Ver, Editar, Excluir) para linhas de tabela e blocos. */
export const IconAction = React.forwardRef<HTMLButtonElement, IconActionProps>(
  ({ icon, label, className, variant = 'ghost', ...props }, ref) => (
    <Button
      ref={ref}
      type="button"
      variant={variant}
      size="icon"
      aria-label={label}
      title={label}
      className={cn(
        'h-8 w-8 shrink-0 text-muted-foreground hover:bg-primary/10 hover:text-primary',
        icon === 'delete' && 'hover:bg-destructive/10 hover:text-destructive',
        className,
      )}
      {...props}
    >
      <BrandIcon name={icon} className="size-[18px]" />
    </Button>
  ),
);
IconAction.displayName = 'IconAction';
