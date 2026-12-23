import { DocumentValidator } from '@/utils/documentValidator';
import { BrandLogo } from '@/components/brand/BrandLogo';

interface SmartApóliceLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
  documentNumber?: string;
}

export function SmartApóliceLogo({ size = 'md', showText = true, className = '', documentNumber }: SmartApóliceLogoProps) {
  const sizeClasses = {
    sm: 'h-8 w-8 sm:h-10 sm:w-10',
    md: 'h-10 w-10 sm:h-12 sm:w-12',
    lg: 'h-12 w-12 sm:h-16 sm:w-16'
  };

  const logoHeights = { sm: 'h-5', md: 'h-6', lg: 'h-8' };

  const textSizeClasses = {
    sm: 'text-base sm:text-lg',
    md: 'text-lg sm:text-xl',
    lg: 'text-xl sm:text-2xl'
  };

  // Detectar tipo de pessoa baseado no documento
  const getPersonTypeLabel = () => {
    if (!documentNumber) return '';
    const docInfo = DocumentValidator.detectDocument(documentNumber);
    if (!docInfo) return '';
    return docInfo.personType === 'PF' ? '(Pessoa Física)' : '(Pessoa Jurídica)';
  };

  const personTypeLabel = getPersonTypeLabel();

  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      {showText ? <BrandLogo className={logoHeights[size]} /> : <BrandLogo variant="symbol" className={sizeClasses[size]} />}
      {showText && personTypeLabel && (
        <span className="text-xs font-normal text-muted-foreground">{personTypeLabel}</span>
      )}
    </div>
  );
}
