import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import smartControlShield from '@/assets/smartcontrol-shield.png';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandIcon } from '@/components/ui/brand-icon';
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

const IconlyHome = ({className}:{className?:string}) => <BrandIcon name="home" className={className} />;
const IconlyDocument = ({className}:{className?:string}) => <BrandIcon name="document" className={className} />;
const IconlyUpload = ({className}:{className?:string}) => <BrandIcon name="upload" className={className} />;
const IconlyFleet = ({className}:{className?:string}) => <BrandIcon name="fleet" className={className} />;
const IconlyFolder = ({className}:{className?:string}) => <BrandIcon name="folder" className={className} />;
const IconlyChart = ({className}:{className?:string}) => <BrandIcon name="chart" className={className} />;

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
        { id: 'claims', title: 'Sinistros', icon: AlertTriangle, badge: 'sinistros' },
        { id: 'frotas', title: 'Gestão de Frotas', icon: IconlyFleet },
      ],
    },
    {
      label: 'Seguros',
      items: [
        { id: 'seguro-garantia', title: 'Seguro Garantia', icon: ShieldCheck },
        { id: 'fianca-locaticia', title: 'Fiança Locatícia', icon: Building2 },
      ],
    },
    {
      label: 'Conteúdo',
      items: [
        { id: 'documentos', title: 'Documentos', icon: IconlyFolder, badge: 'docs' },
        { id: 'contatos', title: 'Contatos', icon: Mail },
        { id: 'export', title: 'Relatórios', icon: IconlyChart },
        { id: 'smartbeneficios', title: 'SmartBenefícios', icon: Heart },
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
        { id: 'users', title: 'Vidas e Beneficiários', icon: Users2 },
        { id: 'claims', title: 'Sinistros', icon: AlertTriangle, badge: 'sinistros' },
        { id: 'frotas', title: 'Gestão de Frotas', icon: IconlyFleet },
        { id: 'aprovacoes', title: 'Aprovações', icon: CheckSquare },
      ],
    },
    {
      label: 'Seguros',
      items: [
        { id: 'seguro-garantia', title: 'Seguro Garantia', icon: ShieldCheck },
        { id: 'fianca-locaticia', title: 'Fiança Locatícia', icon: Building2 },
      ],
    },
    {
      label: 'Conteúdo',
      items: [
        { id: 'documentos', title: 'Documentos', icon: FolderOpen, badge: 'docs' },
        { id: 'contatos', title: 'Contatos', icon: Mail },
        { id: 'export', title: 'Relatórios', icon: BarChart3 },
        { id: 'smartbeneficios', title: 'SmartBenefícios', icon: Heart },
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
      <SidebarHeader className="border-b border-sidebar-border px-3 py-4">
        <div className={cn("flex items-center gap-2.5", !open && "justify-center")}>
          <img
            src={smartControlShield}
            alt="SmartControl"
            className="w-9 h-9 object-contain shrink-0"
          />
          {open && (
            <div className="flex items-baseline leading-none">
              <span className="text-lg font-bold tracking-tight text-foreground">Smart</span>
              <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-[hsl(190,100%,50%)] via-[hsl(220,100%,55%)] to-[hsl(280,100%,55%)] bg-clip-text text-transparent">Control</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      {/* ===== Navigation ===== */}
      <SidebarContent className="px-2 py-2">
        {/* Botão Painel Admin (só admin) */}
        {isAdmin && (
          <div className={cn("mb-2", open ? "px-1" : "px-0 flex justify-center")}>
            <Button
              onClick={() => navigate('/admin')}
              className={cn(
                "gap-2 font-medium bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm",
                open ? "w-full justify-start rounded-lg px-3 py-2 h-9" : "rounded-full w-9 h-9 p-0 justify-center"
              )}
            >
              <Crown className="size-4 shrink-0" />
              {open && <span>Painel Admin</span>}
            </Button>
          </div>
        )}

        {sections.map((section, idx) => (
          <div key={section.label ?? `section-${idx}`} className={cn(idx > 0 && "mt-4")}>
            {/* Section label (uppercase) */}
            {section.label && open && (
              <div className="px-3 pb-1.5">
                <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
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
                        "group flex items-center gap-2.5 text-sm w-full font-medium",
                        "transition-colors duration-150",
                        open ? "rounded-lg px-3 py-2 h-9" : "rounded-lg w-9 h-9 p-0 justify-center mx-auto",
                        isActive
                          ? "bg-primary/15 text-foreground hover:bg-primary/20 dark:bg-primary/25 dark:text-primary-foreground"
                          : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                      )}
                    >
                      <item.icon className={cn(
                        "size-[18px] shrink-0 transition-colors",
                        isActive ? "text-primary dark:text-primary-foreground" : "text-muted-foreground group-hover:text-sidebar-foreground"
                      )} />
                      {open && (
                        <>
                          <span className="truncate flex-1 text-left">{item.title}</span>
                          {/* Badges */}
                          {item.badge === 'docs' && docCount > 0 && (
                            <span className="text-[10px] font-semibold bg-sidebar-accent/80 text-muted-foreground rounded-md px-1.5 py-0.5 min-w-[20px] text-center">
                              {docCount}
                            </span>
                          )}
                          {item.badge === 'sinistros' && sinistrosCount > 0 && (
                            <span className="text-[10px] font-semibold bg-destructive text-destructive-foreground rounded-md px-1.5 py-0.5 min-w-[20px] text-center">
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
      <SidebarFooter className="border-t border-sidebar-border p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2 py-2 w-full",
                "hover:bg-sidebar-accent/60 transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !open && "justify-center"
              )}
              aria-label="Menu da conta"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary text-primary-foreground text-xs font-bold shrink-0">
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
              <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground text-xs font-bold shrink-0">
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
              <Settings className="h-4 w-4" />
              <span>Configurações</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={logout}
              className="cursor-pointer gap-2 text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              <span>Sair</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
