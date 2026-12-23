import { useState } from 'react';
import { LogOut, ChevronDown, PanelLeft, Moon, Sun, Monitor, RefreshCw, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { useTheme } from '@/components/ThemeProvider';
import { NotificationsBell } from '@/components/header/NotificationsBell';
import { GlobalSearch } from '@/components/header/GlobalSearch';
import { HeaderBreadcrumb } from '@/components/header/HeaderBreadcrumb';

interface NavbarProps {
  onMobileMenuToggle: () => void;
  isMobileMenuOpen?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onNavigateSection?: (section: string) => void;
  /** Seção ativa atual — usada pelo breadcrumb e pode ser usada por busca futura. */
  activeSection?: string;
}

export function Navbar({ onMobileMenuToggle, isMobileMenuOpen = false, onRefresh, isRefreshing = false, onNavigateSection, activeSection = 'dashboard' }: NavbarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { logout, user } = useAuth();
  const { profile: userProfile, memberships, activeEmpresa } = useUserProfile();
  const { toast } = useToast();
  const { open } = useSidebar();
  const { theme, setTheme } = useTheme();

  const getRoleLabel = (role: string) => {
    const roles = {
      cliente: 'Cliente',
      administrador: 'Administrador',
      corretora: 'Corretora'
    };
    return roles[role] || role;
  };

  const getRoleBadgeVariant = (role: string) => {
    const variants = {
      cliente: 'default',
      administrador: 'destructive',
      corretora: 'secondary'
    };
    return variants[role] || 'outline';
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleLogout = async () => {
    try {
      setShowUserMenu(false);
      
      toast({
        title: "Saindo...",
        description: "Fazendo logout da sua conta.",
      });
      
      await logout();
    } catch (error) {
      toast({
        title: "Erro no logout",
        description: "Ocorreu um erro ao sair. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  // Use profile data with proper fallbacks
  const preferredAvatarUrl = userProfile?.avatar_url || userProfile?.photo_url;
  const preferredDisplayName = userProfile?.display_name || user?.name || 'Usuário';
  
  // Get active empresa name with null check
  const activeEmpresaName = memberships?.find(m => m.empresa_id === activeEmpresa)?.empresa?.nome;

  return (
    <header className="sticky top-0 z-20 bg-background border-b border-border">
      <div className="flex items-center justify-between gap-2.5 px-4 py-2.5 md:px-7 md:py-3">
        {/* Left side - Toggle buttons */}
        <div className="flex items-center gap-2">
          {/* Desktop Sidebar Toggle */}
          <SidebarTrigger className="hidden lg:grid place-items-center h-[38px] w-[38px] rounded-[10px] border border-border bg-card text-foreground hover:bg-secondary transition-colors motion-reduce:transition-none [&_svg]:size-[19px]" aria-label={open ? 'Recolher menu' : 'Expandir menu'}>
            <PanelLeft strokeWidth={1.5} />
          </SidebarTrigger>
          
          {/* Mobile Menu Toggle */}
          <Button
            variant="outline"
            size="icon"
            onClick={onMobileMenuToggle}
            className="lg:hidden h-[38px] w-[38px] rounded-[10px] border border-border bg-card text-foreground hover:bg-secondary [&_svg]:size-[19px]"
            aria-label="Abrir menu"
            aria-expanded={isMobileMenuOpen}
          >
            <PanelLeft strokeWidth={1.5} />
          </Button>
        </div>

        {/* Centro: Breadcrumb dinâmico (esquerda) + busca global (direita do centro) */}
        <div className="flex-1 flex items-center gap-3 min-w-0 px-1 md:px-2">
          <HeaderBreadcrumb
            activeSection={activeSection}
            onNavigateSection={onNavigateSection}
            className="flex-1"
          />
          <div className={cn(activeSection !== 'dashboard' ? 'shrink-0' : 'flex-1 flex justify-end')}>
            <GlobalSearch onNavigateSection={onNavigateSection} />
          </div>
        </div>

        {/* Right side - Notifications, Refresh, Dark Mode Toggle and User Menu */}
        <div className="flex items-center gap-2.5">
          {/* Notifications bell */}
          <NotificationsBell onNavigateSection={onNavigateSection} />

          {/* Refresh button */}
          {onRefresh && (
            <Button
              variant="outline"
              size="icon"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="hidden sm:inline-flex h-[38px] w-[38px] rounded-[10px] border border-border bg-card text-foreground hover:bg-secondary"
              title="Atualizar apólices"
            >
              <RefreshCw strokeWidth={1.5} className={cn(
                "!size-[19px]",
                isRefreshing && "animate-spin"
              )} />
              <span className="sr-only">Atualizar dados</span>
            </Button>
          )}
          
          {/* Dark mode toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-[38px] w-[38px] rounded-[10px] border border-border bg-card text-foreground hover:bg-secondary"
              >
                {theme === 'light' && <Sun strokeWidth={1.5} className="!size-[19px]" />}
                {theme === 'dark' && <Moon strokeWidth={1.5} className="!size-[19px]" />}
                {theme === 'system' && <Monitor strokeWidth={1.5} className="!size-[19px]" />}
                <span className="sr-only">Alternar tema</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={() => setTheme('light')} className="cursor-pointer">
                <Sun className="mr-2 h-4 w-4" />
                <span>Claro</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('dark')} className="cursor-pointer">
                <Moon className="mr-2 h-4 w-4" />
                <span>Escuro</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('system')} className="cursor-pointer">
                <Monitor className="mr-2 h-4 w-4" />
                <span>Sistema</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}