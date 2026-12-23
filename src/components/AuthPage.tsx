
import { useState, useEffect } from 'react';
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
import { BrandIcon, type BrandIconName } from '@/components/ui/brand-icon';
import { cn } from '@/lib/utils';

const fieldBox =
  'peer h-[52px] w-full rounded-[14px] border border-input bg-card px-3.5 pb-0.5 pt-[18px] text-[15px] text-foreground outline-none transition-colors focus:border-primary motion-reduce:transition-none';
const floatLabel =
  'pointer-events-none absolute left-[15px] top-[17px] text-sm text-muted-foreground transition-all duration-200 peer-focus:top-[7px] peer-focus:text-[11px] peer-[:not(:placeholder-shown)]:top-[7px] peer-[:not(:placeholder-shown)]:text-[11px] motion-reduce:transition-none';
const goButton =
  'mt-2 inline-flex h-[52px] w-full items-center justify-center gap-2.5 rounded-[14px] bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none';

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

/** Campo da tela de entrar: ícone à esquerda e destaque azul no foco. */
function IconField({ icon, children, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: BrandIconName }) {
  return (
    <div className="flex h-[52px] items-center gap-3 rounded-[14px] border border-input bg-card px-3.5 text-muted-foreground transition-[border-color,box-shadow,color] duration-200 focus-within:border-primary focus-within:text-primary focus-within:shadow-[0_0_0_4px_hsl(var(--primary)/0.1)] motion-reduce:transition-none">
      <BrandIcon name={icon} />
      <input className="h-full min-w-0 flex-1 border-0 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground" {...props} />
      {children}
    </div>
  );
}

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

  return (
    <>
      <div className={cn('m-auto w-full max-[860px]:mx-0 max-[860px]:mb-0 max-[860px]:mt-0', isRegister ? 'max-w-[400px]' : 'max-w-[340px]')}>
        {isRegister && (
          <button
            type="button"
            onClick={goBack}
            className="mb-7 inline-flex h-[42px] items-center gap-2 rounded-full border border-input bg-card pl-3.5 pr-[18px] text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
          >
            <BrandIcon name="back" className="size-[18px]" />
            <span>Voltar</span>
          </button>
        )}
        <BrandLogo tone="color" className={isRegister ? 'h-auto w-[150px]' : 'h-auto w-[200px]'} />
        <h1 className={cn('text-2xl font-semibold tracking-[-0.025em]', isRegister ? 'mt-7' : 'mb-5 mt-10 max-[860px]:mt-7')}>
          {isRegister ? 'Crie sua conta' : 'Acesse sua conta'}
        </h1>
        {isRegister && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            {step === 1 ? 'Etapa 1 de 2 — quem é você' : 'Etapa 2 de 2 — seu acesso'}
          </p>
        )}

        {!isRegister ? (
          <form onSubmit={handleLogin} className="grid gap-2.5 animate-sc-up motion-reduce:animate-none">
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
            <IconField
              id="login-email"
              icon="message"
              type="email"
              autoComplete="email"
              placeholder="E-mail"
              aria-label="E-mail"
              value={loginData.email}
              onChange={(e) => setLoginData((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
            <IconField
              id="login-password"
              icon="lock"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Senha"
              aria-label="Senha"
              value={loginData.password}
              onChange={(e) => setLoginData((prev) => ({ ...prev, password: e.target.value }))}
              required
            >
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="grid size-8 flex-none place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <BrandIcon name={showPassword ? 'hide' : 'show'} />
              </button>
            </IconField>
            <button type="submit" className={goButton} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner className="size-4" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar
                  <BrandIcon name="arrowRight" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="mt-6 grid gap-3 animate-sc-up motion-reduce:animate-none">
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

                <div className="grid grid-cols-1 gap-3 min-[460px]:max-[860px]:grid-cols-2 min-[1100px]:grid-cols-2">
                  <div className="relative">
                    <Select value={registerData.role} onValueChange={(value: UserRole) => setRegisterData((prev) => ({ ...prev, role: value }))}>
                      <SelectTrigger id="register-role" aria-label="Tipo de conta" className="h-[52px] rounded-[14px] px-3.5 pb-0.5 pt-[18px] text-[15px]">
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
                      <SelectTrigger id="register-classification" aria-label="Classificação" className="h-[52px] rounded-[14px] px-3.5 pb-0.5 pt-[18px] text-[15px]">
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
                <div className="grid grid-cols-1 gap-3 min-[460px]:max-[860px]:grid-cols-2 min-[1100px]:grid-cols-2">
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
          <p className="mt-3 text-center text-[13px] text-muted-foreground">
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
