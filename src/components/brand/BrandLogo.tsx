import horizontalColor from '@/assets/brand/smartcontrol-horizontal-colorido.svg';
import horizontalWhite from '@/assets/brand/smartcontrol-horizontal-branco.svg';
import horizontalGraphite from '@/assets/brand/smartcontrol-horizontal-grafite.svg';
import symbolBlue from '@/assets/brand/smartcontrol-simbolo-azul.svg';
import symbolWhite from '@/assets/brand/smartcontrol-simbolo-branco.svg';
import symbolGraphite from '@/assets/brand/smartcontrol-simbolo-grafite.svg';
import appIcon from '@/assets/brand/smartcontrol-icone-app.svg';
import { cn } from '@/lib/utils';

type Tone = 'auto' | 'color' | 'white' | 'graphite';

interface BrandLogoProps {
  /** horizontal: símbolo + nome; symbol: só o símbolo; app: ícone quadrado azul. */
  variant?: 'horizontal' | 'symbol' | 'app';
  /** auto troca a versão colorida pela branca no tema escuro. */
  tone?: Tone;
  className?: string;
  alt?: string;
}

const SOURCES = {
  horizontal: { color: horizontalColor, white: horizontalWhite, graphite: horizontalGraphite },
  symbol: { color: symbolBlue, white: symbolWhite, graphite: symbolGraphite },
};

/** Identidade SmartControl. Defina a altura pelo className (ex.: h-6); a largura acompanha. */
export function BrandLogo({ variant = 'horizontal', tone = 'auto', className, alt = 'SmartControl' }: BrandLogoProps) {
  if (variant === 'app') return <img src={appIcon} alt={alt} className={cn('block h-9 w-9', className)} />;
  const set = SOURCES[variant];
  const base = cn('block w-auto', variant === 'horizontal' ? 'h-6' : 'h-7', className);
  if (tone === 'auto' && variant === 'horizontal') {
    return (
      <>
        <img src={set.color} alt={alt} className={cn(base, 'dark:hidden')} />
        <img src={set.white} alt={alt} className={cn(base, 'hidden dark:block')} />
      </>
    );
  }
  return <img src={set[tone === 'auto' ? 'color' : tone]} alt={alt} className={base} />;
}
