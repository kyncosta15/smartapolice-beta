import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfile } from '@/hooks/useUserProfile';

interface TenantContextType {
  activeEmpresaId: string | null;
  activeEmpresaName: string | null;
  setActiveEmpresa: (empresaId: string) => void;
  memberships: any[];
  loading: boolean;
}

const defaultTenantContext: TenantContextType = {
  activeEmpresaId: null,
  activeEmpresaName: null,
  setActiveEmpresa: () => {},
  memberships: [],
  loading: true,
};

export const TenantContext = createContext<TenantContextType>(defaultTenantContext);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();

  if (authLoading || !user) {
    return (
      <TenantContext.Provider
        value={{
          activeEmpresaId: null,
          activeEmpresaName: null,
          setActiveEmpresa: async () => {},
          memberships: [],
          loading: authLoading,
        }}
      >
        {children}
      </TenantContext.Provider>
    );
  }

  return <AuthenticatedTenantProvider>{children}</AuthenticatedTenantProvider>;
}

function AuthenticatedTenantProvider({ children }: { children: React.ReactNode }) {
  const { memberships, activeEmpresa, setDefaultEmpresa, loading } = useUserProfile();
  const [activeEmpresaName, setActiveEmpresaName] = useState<string | null>(null);

  useEffect(() => {
    if (activeEmpresa && memberships.length > 0) {
      const empresaData = memberships.find(m => m.empresa_id === activeEmpresa);
      setActiveEmpresaName(empresaData?.empresa?.nome || null);
    }
  }, [activeEmpresa, memberships]);

  const handleSetActiveEmpresa = async (empresaId: string) => {
    await setDefaultEmpresa(empresaId);
  };

  return (
    <TenantContext.Provider
      value={{
        activeEmpresaId: activeEmpresa,
        activeEmpresaName,
        setActiveEmpresa: handleSetActiveEmpresa,
        memberships,
        loading,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  return context;
}