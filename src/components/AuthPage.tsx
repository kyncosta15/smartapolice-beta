
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, XCircle, Loader2, AlertTriangle, WifiOff } from 'lucide-react';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { progressToast } from '@/hooks/use-progress-toast';
import { Spinner } from '@/components/ui/spinner';
import { useClienteLookup } from '@/hooks/useClienteLookup';
import { translateAuthError } from '@/lib/authErrorMessages';
import { useSystemStatus } from '@/hooks/useSystemStatus';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { cn } from '@/lib/utils';

const fieldBox =
  'peer h-[52px] w-full rounded-[10px] border border-input bg-card px-3.5 pb-0.5 pt-[18px] text-[15px] text-foreground outline-none transition-colors focus:border-primary motion-reduce:transition-none';
const floatLabel =
  'pointer-events-none absolute left-[15px] top-[17px] text-sm text-muted-foreground transition-all duration-200 peer-focus:top-[7px] peer-focus:text-[11px] peer-[:not(:placeholder-shown)]:top-[7px] peer-[:not(:placeholder-shown)]:text-[11px] motion-reduce:transition-none';
const goButton =
  'mt-3 inline-flex h-[50px] w-full items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none';

/** Campo com rótulo flutuante, como no novo login. */
function FloatField({ label, className, children, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="relative block">
      <input placeholder=" " className={cn(fieldBox, className)} {...props} />
      <span className={floatLabel}>{label}</span>
      {children}
    </label>
  );
}

const EyeIcon = ({ off }: { off: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);

export const AuthPage = () => {
  const { login, register, isLoading } = useAuth();
  const { toast } = useToast();
  const { result: lookupResult, searchByDocument, reset: resetLookup } = useClienteLookup();
  
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  });
  
  const [registerData, setRegisterData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    document: '',
    company: '',
    phone: '',
    role: 'cliente' as UserRole,
    classification: 'Corretora' as 'Corretora' | 'Gestão RH'
  });

  const [personType, setPersonType] = useState<'pf' | 'pj'>('pf');
  // Navegação visual: entrar | criar conta (em duas etapas)
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<1 | 2>(1);
  const [showPassword, setShowPassword] = useState(false);
  
  // Auto-preencher nome quando encontrar cliente
  useEffect(() => {
    if (lookupResult.found && lookupResult.name && !registerData.name) {
      setRegisterData(prev => ({ ...prev, name: lookupResult.name || '' }));
    }
  }, [lookupResult.found, lookupResult.name]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!loginData.email || !loginData.password) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos",
        variant: "destructive"
      });
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const result = await login(loginData.email, loginData.password);
      
      if (result.success) {
        progressToast({
          title: "Login realizado com sucesso!",
          variant: "success",
          duration: 2000,
          showProgress: true,
        });
      } else {
        toast({
          title: "Não foi possível entrar",
          description: translateAuthError(result.error || "Erro no login"),
          variant: "destructive"
        });
      }
    } catch (err) {
      toast({
        title: "Não foi possível entrar",
        description: translateAuthError(err),
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const { status: systemStatus, message: systemMessage } = useSystemStatus();

  // Etapa 1 do cadastro: confere documento e nome com as mesmas regras do envio final.
  const validateStepOne = () => {
    const fail = (title: string, description: string) => {
      toast({ title, description, variant: 'destructive' });
      return false;
    };
    if (lookupResult.alreadyRegistered) return fail('Documento já cadastrado', 'Este CPF/CNPJ já possui uma conta no sistema.');
    if (!registerData.name || !registerData.document) return fail('Erro', 'Preencha todos os campos obrigatórios');
    const digits = registerData.document.replace(/\D/g, '');
    if (digits.length !== (personType === 'pf' ? 11 : 14)) return fail('Erro', personType === 'pf' ? 'CPF deve ter 11 dígitos' : 'CNPJ deve ter 14 dígitos');
    if (/^(\d)\1+$/.test(digits)) return fail('Erro', personType === 'pf' ? 'CPF inválido' : 'CNPJ inválido');
    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (step === 1) {
      if (validateStepOne()) setStep(2);
      return;
    }
    
    // Prevent multiple rapid submissions
    if (isSubmitting) return;

    // Verificar se o documento já está cadastrado
    if (lookupResult.alreadyRegistered) {
      toast({
        title: "Documento já cadastrado",
        description: "Este CPF/CNPJ já possui uma conta no sistema.",
        variant: "destructive"
      });
      return;
    }
    
    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: "Erro",
        description: "Senhas não coincidem",
        variant: "destructive"
      });
      return;
    }

    if (!registerData.email || !registerData.password || !registerData.name || !registerData.document) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive"
      });
      return;
    }

    // Validar quantidade de dígitos CPF/CNPJ
    const expectedLength = personType === 'pf' ? 11 : 14;
    const cleanDocument = registerData.document.replace(/\D/g, '');
    
    if (cleanDocument.length !== expectedLength) {
      toast({
        title: "Erro",
        description: personType === 'pf' 
          ? "CPF deve ter 11 dígitos" 
          : "CNPJ deve ter 14 dígitos",
        variant: "destructive"
      });
      return;
    }

    // Verificar se não são todos dígitos iguais
    if (/^(\d)\1+$/.test(cleanDocument)) {
      toast({
        title: "Erro",
        description: personType === 'pf' ? "CPF inválido" : "CNPJ inválido",
        variant: "destructive"
      });
      return;
    }

    if (registerData.password.length < 6) {
      toast({
        title: "Erro",
        description: "A senha deve ter pelo menos 6 caracteres",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const result = await register({
        ...registerData,
        classification: registerData.classification
      });
      
      if (result.success) {
        toast({
          title: "Sucesso",
          description: "Conta criada com sucesso! Verifique seu email para confirmar.",
        });
        // Reset form
        setRegisterData({
          email: '',
          password: '',
          confirmPassword: '',
          name: '',
          document: '',
          company: '',
          phone: '',
          role: 'cliente' as UserRole,
          classification: 'Corretora' as 'Corretora' | 'Gestão RH'
        });
        setPersonType('pf');
        setStep(1);
      } else {
        toast({
          title: "Erro na criação da conta",
          description: result.error || "Erro ao criar conta",
          variant: "destructive"
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const docLength = personType === 'pf' ? 11 : 14;
  const docComplete = registerData.document.replace(/\D/g, '').length === docLength;
  const isRegister = mode === 'register';

  const goBack = () => {
    if (step === 2) setStep(1);
    else setMode('login');
  };

  const backClass =
    'absolute left-4 top-3.5 z-10 inline-flex h-[42px] items-center gap-2 rounded-full border border-input bg-card pl-3.5 pr-[18px] text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary min-[861px]:left-6 min-[861px]:top-[22px] motion-reduce:transition-none';
  const backIcon = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );

  return (
    <>
      {isRegister ? (
        <button type="button" onClick={goBack} className={backClass}>
          {backIcon}
          <span>Voltar</span>
        </button>
      ) : (
        <Link to="/" className={backClass}>
          {backIcon}
          <span>Voltar</span>
        </Link>
      )}

      <div className={cn('m-auto w-full text-center', isRegister ? 'max-w-[420px] pb-7 pt-[52px] min-[861px]:pb-6 min-[861px]:pt-14' : 'max-w-[320px] pb-7 pt-12 min-[861px]:py-6')}>
        <div className="flex justify-center">
          <BrandLogo tone="color" className={isRegister ? 'h-[25px]' : 'h-[34px]'} />
        </div>
        <h1 className={cn('text-[26px] font-semibold tracking-[-0.025em]', isRegister ? 'mt-6' : 'mt-7 min-[861px]:mt-10')}>
          {isRegister ? 'Crie sua conta' : 'Acesse sua conta'}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {!isRegister
            ? 'Apólices, frotas e colaboradores em um só painel.'
            : step === 1
              ? 'Etapa 1 de 2 — quem é você'
              : 'Etapa 2 de 2 — seu acesso'}
        </p>

        {!isRegister ? (
          <form onSubmit={handleLogin} className="mt-7 grid gap-3 text-left animate-sc-up motion-reduce:animate-none">
            {(systemStatus === 'offline' || systemStatus === 'degraded') && (
              <div
                className={cn(
                  'flex items-start gap-2 rounded-[10px] p-3 text-sm',
                  systemStatus === 'offline' ? 'bg-bad-bg text-bad' : 'bg-warn-bg text-warn',
                )}
              >
                {systemStatus === 'offline' ? (
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div>
                  <p className="font-medium">{systemStatus === 'offline' ? 'Servidor indisponível' : 'Sistema instável'}</p>
                  <p className="opacity-90">{systemMessage}. O login pode falhar — tente novamente em instantes.</p>
                </div>
              </div>
            )}
            <FloatField
              id="login-email"
              label="E-mail"
              type="email"
              autoComplete="email"
              value={loginData.email}
              onChange={(e) => setLoginData((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
            <FloatField
              id="login-password"
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pr-12"
              value={loginData.password}
              onChange={(e) => setLoginData((prev) => ({ ...prev, password: e.target.value }))}
              required
            >
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setShowPassword((v) => !v);
                }}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-2 top-[9px] grid size-[34px] place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <EyeIcon off={showPassword} />
              </button>
            </FloatField>
            <button type="submit" className={goButton} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner className="mr-2 size-4" />
                  Entrando...
                </>
              ) : (
                'Entrar'
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="mt-7 grid gap-3 text-left animate-sc-up motion-reduce:animate-none">
            {step === 1 ? (
              <fieldset className="grid min-w-0 gap-3">
                <div className="flex justify-center gap-6" role="group" aria-label="Tipo de Pessoa">
                  {([['pf', 'Pessoa física'], ['pj', 'Pessoa jurídica']] as const).map(([value, text]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={personType === value}
                      onClick={() => setPersonType(value)}
                      className={cn(
                        'border-b-[1.5px] py-1 text-[13px] font-medium',
                        personType === value ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground',
                      )}
                    >
                      {text}
                    </button>
                  ))}
                </div>

                <div>
                  <FloatField
                    id="register-document"
                    label={personType === 'pf' ? 'CPF *' : 'CNPJ *'}
                    inputMode="numeric"
                    className="pr-11"
                    value={registerData.document}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      const maxLength = personType === 'pf' ? 11 : 14;
                      if (value.length <= maxLength) {
                        let formatted = value;
                        if (personType === 'pf') {
                          formatted = value
                            .replace(/(\d{3})(\d)/, '$1.$2')
                            .replace(/(\d{3})(\d)/, '$1.$2')
                            .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
                        } else {
                          formatted = value
                            .replace(/(\d{2})(\d)/, '$1.$2')
                            .replace(/(\d{3})(\d)/, '$1.$2')
                            .replace(/(\d{3})(\d)/, '$1/$2')
                            .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
                        }
                        setRegisterData((prev) => ({ ...prev, document: formatted }));

                        // Buscar cliente quando completar o documento
                        if (value.length === maxLength) {
                          searchByDocument(formatted, personType);
                        } else {
                          resetLookup();
                        }
                      }
                    }}
                    required
                  >
                    <span className="absolute right-3.5 top-4">
                      {lookupResult.loading && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
                      {!lookupResult.loading && lookupResult.alreadyRegistered && <XCircle className="h-5 w-5 text-bad" />}
                      {!lookupResult.loading && !lookupResult.alreadyRegistered && lookupResult.found && <CheckCircle className="h-5 w-5 text-ok" />}
                      {!lookupResult.loading && !lookupResult.alreadyRegistered && docComplete && !lookupResult.found && <XCircle className="h-5 w-5 text-warn" />}
                    </span>
                  </FloatField>
                  <div className="mt-1.5 flex items-center justify-between gap-3 px-1">
                    <p className="text-xs text-muted-foreground">{personType === 'pf' ? '11 dígitos' : '14 dígitos'}</p>
                    {!lookupResult.loading && docComplete && (
                      <p className={cn('text-xs font-medium', lookupResult.alreadyRegistered ? 'text-bad' : lookupResult.found ? 'text-ok' : 'text-warn')}>
                        {lookupResult.alreadyRegistered
                          ? '✗ Já cadastrado no sistema'
                          : lookupResult.found
                            ? '✓ Encontrado no INFOCAP'
                            : '⚠ Não encontrado'}
                      </p>
                    )}
                  </div>
                </div>

                <FloatField
                  id="register-name"
                  label={personType === 'pf' ? 'Nome *' : 'Razão social *'}
                  value={registerData.name}
                  onChange={(e) => setRegisterData((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />

                {personType === 'pj' && (
                  <FloatField
                    id="register-company"
                    label="Nome fantasia"
                    value={registerData.company}
                    onChange={(e) => setRegisterData((prev) => ({ ...prev, company: e.target.value }))}
                  />
                )}

                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                  <div className="relative">
                    <Select value={registerData.role} onValueChange={(value: UserRole) => setRegisterData((prev) => ({ ...prev, role: value }))}>
                      <SelectTrigger id="register-role" aria-label="Tipo de conta" className="h-[52px] rounded-[10px] px-3.5 pb-0.5 pt-[18px] text-[15px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cliente">Cliente</SelectItem>
                        <SelectItem value="rh">RH</SelectItem>
                        <SelectItem value="administrador">Administrador</SelectItem>
                        <SelectItem value="corretora_admin">Corretora Admin</SelectItem>
                        <SelectItem value="gestor_rh">Gestor RH</SelectItem>
                        <SelectItem value="financeiro">Financeiro</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="pointer-events-none absolute left-[15px] top-[7px] text-[11px] text-muted-foreground">Tipo de conta *</span>
                  </div>
                  <div className="relative">
                    <Select
                      value={registerData.classification}
                      onValueChange={(value: 'Corretora' | 'Gestão RH') => setRegisterData((prev) => ({ ...prev, classification: value }))}
                    >
                      <SelectTrigger id="register-classification" aria-label="Classificação" className="h-[52px] rounded-[10px] px-3.5 pb-0.5 pt-[18px] text-[15px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Corretora">Corretora</SelectItem>
                        <SelectItem value="Gestão RH">Gestão RH</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="pointer-events-none absolute left-[15px] top-[7px] text-[11px] text-muted-foreground">Classificação *</span>
                  </div>
                </div>

                <button type="submit" className={goButton}>Continuar</button>
              </fieldset>
            ) : (
              <fieldset className="grid min-w-0 gap-3">
                <FloatField
                  id="register-email"
                  label="E-mail *"
                  type="email"
                  autoComplete="email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData((prev) => ({ ...prev, email: e.target.value }))}
                  required
                />
                <FloatField
                  id="register-phone"
                  label="Telefone (opcional)"
                  type="tel"
                  autoComplete="tel"
                  value={registerData.phone}
                  onChange={(e) => setRegisterData((prev) => ({ ...prev, phone: e.target.value }))}
                />
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                  <FloatField
                    id="register-password"
                    label="Senha *"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    value={registerData.password}
                    onChange={(e) => setRegisterData((prev) => ({ ...prev, password: e.target.value }))}
                    required
                  />
                  <FloatField
                    id="register-confirm"
                    label="Confirmar *"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                    required
                  />
                </div>
                <p className="min-h-[18px] text-center text-[13px] text-muted-foreground" role="status">
                  A senha precisa de pelo menos 6 caracteres.
                </p>
                <button type="submit" className={goButton} disabled={isLoading || isSubmitting}>
                  {isLoading || isSubmitting ? (
                    <>
                      <Spinner className="mr-2 size-4" />
                      Criando...
                    </>
                  ) : (
                    'Criar conta'
                  )}
                </button>
              </fieldset>
            )}
            <div className="mt-[18px] flex justify-center gap-1.5" aria-hidden="true">
              <i className="h-[3px] w-11 rounded-sm bg-primary" />
              <i className={cn('h-[3px] w-11 rounded-sm transition-colors motion-reduce:transition-none', step === 2 ? 'bg-primary' : 'bg-input')} />
            </div>
          </form>
        )}

        {!isRegister && (
          <p className="mt-5 text-[13px] text-muted-foreground">
            Ainda não tem conta?
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setStep(1);
              }}
              className="ml-1 rounded-sm text-[13px] font-semibold text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Criar conta
            </button>
          </p>
        )}
      </div>
    </>
  );
};
