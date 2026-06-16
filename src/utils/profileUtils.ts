import { SupabaseClient } from '@supabase/supabase-js';

/**
 * Garante que o usuário tenha um profile + empresa válida vinculada.
 *
 * Importante: SEMPRE deriva o nome/slug/cnpj da empresa a partir do EMAIL
 * REAL do usuário autenticado (`user.email`), nunca de `user_metadata.email`
 * ou de qualquer outro campo que possa ter sido herdado/copiado de outro
 * cadastro. Isso evita o bug em que um novo usuário acabava vinculado
 * a uma empresa "Cliente - email-de-outro@dominio.com".
 */
export async function ensureProfileAndCompany(supabase: SupabaseClient) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("not_authenticated");

  const authEmail = user.email?.toLowerCase().trim();
  if (!authEmail) throw new Error("missing_auth_email");

  // Nome esperado para a empresa "individual" deste usuário.
  // Sempre baseado no e-mail real autenticado.
  const expectedEmpresaName = `Cliente - ${authEmail}`;
  const expectedSlug = expectedEmpresaName.toLowerCase().replace(/[^a-z0-9]/g, '-');

  // Tenta achar profile
  let { data: profile } = await supabase
    .from("user_profiles")
    .select("id, default_empresa_id")
    .eq("id", user.id)
    .maybeSingle();

  // Carrega todas as memberships do usuário
  const { data: memberships } = await supabase
    .from("user_memberships")
    .select("empresa_id, empresas:empresa_id (id, nome)")
    .eq("user_id", user.id);

  let empresaId: string | undefined = profile?.default_empresa_id ?? undefined;

  // Se o default aponta para uma empresa que NÃO é deste usuário, descarta.
  if (empresaId) {
    const m = (memberships || []).find((x: any) => x.empresa_id === empresaId);
    const nome = (m?.empresas as any)?.nome as string | undefined;
    const looksLikeOtherUser =
      typeof nome === 'string' &&
      nome.toLowerCase().startsWith('cliente - ') &&
      !nome.toLowerCase().includes(authEmail);
    if (!m || looksLikeOtherUser) {
      empresaId = undefined;
    }
  }

  // Caso ainda não tenha empresa válida, tenta uma membership já existente
  // que claramente NÃO seja de outro usuário.
  if (!empresaId && memberships && memberships.length > 0) {
    const valid = memberships.find((x: any) => {
      const nome = (x.empresas as any)?.nome as string | undefined;
      if (!nome) return true;
      if (!nome.toLowerCase().startsWith('cliente - ')) return true;
      return nome.toLowerCase().includes(authEmail);
    });
    if (valid) empresaId = valid.empresa_id;
  }

  // Se ainda não tem, cria a empresa do usuário a partir do EMAIL REAL.
  if (!empresaId) {
    const { data: empresa, error: e1 } = await supabase
      .from("empresas")
      .insert({
        nome: expectedEmpresaName,
        cnpj: authEmail.replace('@', '').replace(/\./g, ''),
        slug: expectedSlug,
      })
      .select("id")
      .single();
    if (e1) throw e1;
    empresaId = empresa.id;

    const { error: e2 } = await supabase
      .from("user_memberships")
      .insert({
        user_id: user.id,
        empresa_id: empresaId,
        role: 'owner',
      });
    if (e2) throw e2;
  }

  // Cria/atualiza o profile com a empresa correta.
  if (!profile) {
    const { error: e3 } = await supabase
      .from("user_profiles")
      .insert({
        id: user.id,
        display_name: user.user_metadata?.full_name || authEmail,
        default_empresa_id: empresaId,
      });
    if (e3) throw e3;
  } else if (profile.default_empresa_id !== empresaId) {
    const { error: e4 } = await supabase
      .from("user_profiles")
      .update({ default_empresa_id: empresaId })
      .eq("id", user.id);
    if (e4) throw e4;
  }

  return { user, empresa_id: empresaId };
}