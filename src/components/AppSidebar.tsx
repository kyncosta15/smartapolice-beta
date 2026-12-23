import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { BrandLogo } from '@/components/brand/BrandLogo';
import {
  LayoutDashboard,
  FileText,
  Upload,
  AlertTriangle,
  Car,
  ShieldCheck,
  Building2,
  FolderOpen,
  Mail,
  BarChart3,
  Heart,
  Shield,
  LogOut,
  Settings,
  Users2,
  CheckSquare,
  Crown,
  ChevronDown,
  Truck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandIcon, type BrandIconName } from '@/components/ui/brand-icon';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from '@/components/ui/sidebar';

interface AppSidebarProps {
  onSectionChange: (section: string) => void;
  activeSection: string;
}

interface NavItem {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: 'docs' | 'sinistros';
}

interface NavSection {
  label?: string; // Sem label = sem header de seção (ex: Dashboard)
  items: NavItem[];
}

const iconly = (name: BrandIconName) => ({ className }: { className?: string }) => <BrandIcon name={name} className={className} />;
const IconlyHome = iconly('category');
const IconlyDocument = iconly('document');
const IconlyUpload = iconly('uploadSimple');
const IconlyFolder = iconly('folder');
const IconlyChart = iconly('chart');
const IconlyDanger = iconly('danger');
const IconlyShield = iconly('protection');
const IconlyHouse = iconly('home');
const IconlyMessage = iconly('message');
const IconlyUsers = iconly('users');
const IconlyUser = iconly('user');
const IconlyTick = iconly('tick');
// O Iconly não tem caminhão: ícone de linha equivalente.
const IconlyFleet = ({ className }: { className?: string }) => <Truck className={className} strokeWidth={1.5} />;

export function AppSidebar({ onSectionChange, activeSection }: AppSidebarProps) {
  const { user, profile, logout } = useAuth();
  const { open } = useSidebar();
  const navigate = useNavigate();
  const { activeEmpresaId, activeEmpresaName } = useTenant();
  const [docCount, setDocCount] = useState<number>(0);
  const [sinistrosCount, setSinistrosCount] = useState<number>(0);
  

  // ===== Counters =====
  useEffect(() => {
    if (!user) return;
    const fetchCount = async () => {
      let query = supabase
        .from('documents')
        .select('id', { count: 'exact', head: true })
        .is('deleted_at', null);
      if (activeEmpresaId) query = query.eq('account_id', activeEmpresaId);
      const { count } = await query;
      setDocCount(count ?? 0);
    };
    fetchCount();
    const channel = supabase
      .channel('doc-count-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'documents' }, fetchCount)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, activeEmpresaId]);

  useEffect(() => {
    if (!user) return;
    const fetchSinistrosCount = async () => {
      const OPEN_STATUSES = ['aberto', 'em_analise', 'em_andamento', 'open'];
      const CLOSED_STATUSES = ['finalizado', 'finalizado_inatividade', 'encerrado', 'pago', 'closed', 'indenizado', 'negado'];
      const { data } = await supabase
        .from('tickets')
        .select('status, status_indenizacao')
        .eq('tipo', 'sinistro');
      const rows = data ?? [];
      let open = 0;
      for (const r of rows) {
        const s = (r.status ?? '').toLowerCase();
        const si = (r.status_indenizacao ?? '').toLowerCase();
        const isClosed = CLOSED_STATUSES.includes(s) || (si && CLOSED_STATUSES.includes(si));
        if (!isClosed && OPEN_STATUSES.includes(s)) open++;
      }
      setSinistrosCount(open);
    };
    fetchSinistrosCount();
    const channel = supabase
      .channel('sinistros-count-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, fetchSinistrosCount)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const isAdmin = profile?.is_admin === true;

  // ===== Navigation organizada em seções (estilo do print) =====
  const clientSections: NavSection[] = [
    {
      items: [{ id: 'dashboard', title: 'Dashboard', icon: IconlyHome }],
    },
    {
      label: 'Apólices',
      items: [
        { id: 'policies', title: 'Minhas Apólices', icon: IconlyDocument },
        { id: 'upload', title: 'Upload', icon: IconlyUpload },
      ],
    },
    {
      label: 'Gestão',
      items: [
        { id: 'claims', title: 'Sinistros', icon: IconlyDanger, badge: 'sinistros' },
        { id: 'frotas', title: 'Gestão de Frotas', icon: IconlyFleet },
      ],
    },
    {
      label: 'Seguros',
      items: [
        { id: 'seguro-garantia', title: 'Seguro Garantia', icon: IconlyShield },
        { id: 'fianca-locaticia', title: 'Fiança Locatícia', icon: IconlyHouse },
      ],
    },
    {
      label: 'Conteúdo',
      items: [
        { id: 'documentos', title: 'Documentos', icon: IconlyFolder, badge: 'docs' },
        { id: 'contatos', title: 'Contatos', icon: IconlyMessage },
        { id: 'export', title: 'Relatórios', icon: IconlyChart },
        { id: 'smartbeneficios', title: 'SmartBenefícios', icon: IconlyUsers },
      ],
    },
  ];

  const adminSections: NavSection[] = [
    {
      items: [{ id: 'dashboard', title: 'Dashboard', icon: IconlyHome }],
    },
    {
      label: 'Apólices',
      items: [
        { id: 'policies', title: 'Minhas Apólices', icon: IconlyDocument },
        { id: 'upload', title: 'Upload', icon: IconlyUpload },
      ],
    },
    {
      label: 'Gestão',
      items: [
        { id: 'users', title: 'Vidas e Beneficiários', icon: IconlyUser },
        { id: 'claims', title: 'Sinistros', icon: IconlyDanger, badge: 'sinistros' },
        { id: 'frotas', title: 'Gestão de Frotas', icon: IconlyFleet },
        { id: 'aprovacoes', title: 'Aprovações', icon: IconlyTick },
      ],
    },
    {
      label: 'Seguros',
      items: [
        { id: 'seguro-garantia', title: 'Seguro Garantia', icon: IconlyShield },
        { id: 'fianca-locaticia', title: 'Fiança Locatícia', icon: IconlyHouse },
      ],
    },
    {
      label: 'Conteúdo',
      items: [
        { id: 'documentos', title: 'Documentos', icon: IconlyFolder, badge: 'docs' },
        { id: 'contatos', title: 'Contatos', icon: IconlyMessage },
        { id: 'export', title: 'Relatórios', icon: IconlyChart },
        { id: 'smartbeneficios', title: 'SmartBenefícios', icon: IconlyUsers },
      ],
    },
    {
      label: 'Consultoria',
      items: [
        { id: '__route:/consultoria-premium', title: 'Consultoria Premium', icon: Crown },
      ],
    },
  ];

  const sections = isAdmin ? adminSections : clientSections;

  // (busca global removida da sidebar)

  // activeEmpresaName já vem de useTenant() no topo
  // Limpa prefixos tipo "Cliente - foo@bar" → "foo@bar"
  const cleanCompanyName = (activeEmpresaName || '')
    .replace(/^\s*cliente\s*[-–—:]\s*/i, '')
    .trim();
  const isEmailLike = (v: string) => /\S+@\S+\.\S+/.test(v);
  const currentEmail = (user as any)?.email || '';
  // Nome de empresa que na verdade é um email antigo não deve ser exibido
  const companyName = cleanCompanyName && !isEmailLike(cleanCompanyName) ? cleanCompanyName : '';
  const rawUserName = profile?.full_name || currentEmail.split('@')[0] || 'Usuário';
  // Prioriza nome real do cliente (perfil/empresa); evita usar email como label
  const displayName = (profile?.full_name && profile.full_name.trim())
    || companyName
    || rawUserName;
  const accountLabel = displayName;
  const userName = displayName;
  const accountInitials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'US';
  const companyLabel = (companyName || '').toUpperCase();
  const secondaryLabel = companyLabel && companyLabel !== displayName.toUpperCase()
    ? companyLabel
    : (currentEmail || null);

  return (
    <Sidebar collapsible="icon" className="hidden lg:flex border-r border-sidebar-border">
      {/* ===== Header: Logo SmartControl ===== */}
      <SidebarHeader className="px-3 pb-2.5 pt-4">
        <div className={cn("flex h-10 items-center px-2", !open && "justify-center px-0")}>
          {open ? <BrandLogo className="h-6" /> : <BrandLogo variant="symbol" className="h-7" />}
        </div>
      </SidebarHeader>

      {/* ===== Navigation ===== */}
      <SidebarContent className="px-3 py-1">
        {/* Botão Painel Admin (só admin) */}
        {isAdmin && (
          <div className={cn("mb-2", open ? "px-1" : "px-0 flex justify-center")}>
            <Button
              onClick={() => navigate('/admin')}
              className={cn(
                "gap-2 font-semibold",
                open ? "w-full justify-start rounded-[10px] px-2.5 h-[38px]" : "rounded-[10px] w-[38px] h-[38px] p-0 justify-center"
              )}
            >
              <Crown className="size-4 shrink-0" />
              {open && <span>Painel Admin</span>}
            </Button>
          </div>
        )}

        {sections.map((section, idx) => (
          <div key={section.label ?? `section-${idx}`} className={cn(idx > 0 && (open ? "mt-[18px]" : "mt-3"))}>
            {/* Section label (uppercase) */}
            {section.label && open && (
              <div className="px-2.5 pb-1.5">
                <span className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  {section.label}
                </span>
              </div>
            )}

            <SidebarMenu className="gap-0.5">
              {section.items.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      onClick={() => {
                        if (item.id.startsWith('__route:')) {
                          navigate(item.id.replace('__route:', ''));
                        } else {
                          onSectionChange(item.id);
                        }
                      }}
                      isActive={isActive}
                      tooltip={item.title}
                      className={cn(
                        "group flex items-center gap-[11px] text-sm w-full font-medium whitespace-nowrap",
                        "transition-colors duration-200 motion-reduce:transition-none",
                        open ? "rounded-[10px] px-2.5 h-[38px]" : "rounded-[10px] w-[38px] h-[38px] p-0 justify-center mx-auto",
                        isActive
                          ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                          : "text-muted-foreground hover:bg-background hover:text-foreground"
                      )}
                    >
                      <item.icon className="size-[19px] shrink-0" />
                      {open && (
                        <>
                          <span className="truncate flex-1 text-left">{item.title}</span>
                          {/* Badges */}
                          {item.badge === 'docs' && docCount > 0 && (
                            <span className={cn("text-[11px] rounded-full px-2 py-px", isActive ? "bg-white/20 text-primary-foreground" : "bg-soft text-primary")}>
                              {docCount}
                            </span>
                          )}
                          {item.badge === 'sinistros' && sinistrosCount > 0 && (
                            <span className={cn("text-[11px] rounded-full px-2 py-px", isActive ? "bg-white/20 text-primary-foreground" : "bg-bad-bg text-bad")}>
                              {sinistrosCount}
                            </span>
                          )}
                        </>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </div>
        ))}
      </SidebarContent>

      {/* ===== Footer: Account dropdown (estilo SANDBOX ACCOUNT) ===== */}
      <SidebarFooter className="border-t border-sidebar-border px-3 pb-3 pt-3.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] px-1.5 py-1.5 w-full",
                "hover:bg-background transition-colors motion-reduce:transition-none",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !open && "justify-center"
              )}
              aria-label="Menu da conta"
            >
              <div className="flex items-center justify-center w-[34px] h-[34px] rounded-[10px] bg-soft text-primary text-xs font-semibold shrink-0">
                {accountInitials}
              </div>
              {open && (
                <>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-semibold text-sidebar-foreground truncate leading-tight tracking-wide">
                      {accountLabel}
                    </p>
                    {secondaryLabel && (
                      <p className="text-[11px] text-muted-foreground leading-tight truncate">
                        {secondaryLabel}
                      </p>
                    )}
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            className="w-60 bg-card border-border z-[9999]"
          >
            <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
              <div className="flex items-center justify-center w-9 h-9 rounded-[10px] bg-soft text-primary text-xs font-semibold shrink-0">
                {accountInitials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate tracking-wide">
                  {accountLabel}
                </p>
                {secondaryLabel && (
                  <p className="text-[11px] font-normal text-muted-foreground truncate">
                    {secondaryLabel}
                  </p>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onSectionChange('settings')}
              className="cursor-pointer gap-2"
            >
              <BrandIcon name="settings" className="size-4" />
              <span>Configurações</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={logout}
              className="cursor-pointer gap-2 text-destructive focus:text-destructive"
            >
              <BrandIcon name="logout" className="size-4" />
              <span>Sair</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
