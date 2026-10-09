import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { BrandIcon } from '@/components/ui/brand-icon';
import { EndorsementImportDialog, type PolicyOption } from './EndorsementImportDialog';
import { downloadDocumentFile } from '@/lib/storageUrl';
import { endorsementClassification, normalizeIdentifier } from '@/types/endorsements';
import { useToast } from '@/hooks/use-toast';

const money = (v: number | null) => v === null ? 'Não informado' : new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v);
const date = (v: string | null) => { if (!v) return '—'; const [y,m,d] = v.split('-'); return `${d}/${m}/${y}`; };
export function EndorsementsWorkspace({ policyId }: { policyId?: string }) {
  const { activeEmpresaId, activeEmpresaName } = useTenant(); const { toast } = useToast();
  const [showImport,setShowImport] = useState(false); const [search,setSearch] = useState(''); const [status,setStatus] = useState('todos'); const [filterPolicy,setFilterPolicy] = useState('todas'); const [page,setPage] = useState(0); const [expanded,setExpanded] = useState<string | null>(null);
  const options = useQuery({ queryKey:['endorsement-policy-options',activeEmpresaId],enabled:Boolean(activeEmpresaId),staleTime:300000,refetchOnWindowFocus:false,queryFn:async () => {
    if (!activeEmpresaId) return [];
    const {data,error} = await supabase.rpc('endorsement_policy_options',{p_empresa_id:activeEmpresaId}); if(error) throw error; return (data || []) as PolicyOption[];
  }});
  const records = useQuery({ queryKey:['fleet-endorsements',activeEmpresaId,policyId],enabled:Boolean(activeEmpresaId),staleTime:300000,refetchOnWindowFocus:false,queryFn:async () => {
    const vehicles = []; let vehicleOffset=0;
    while(activeEmpresaId) {
      const {data,error}=await supabase.from('fleet_endorsement_vehicles').select('*').eq('empresa_id',activeEmpresaId).order('id').range(vehicleOffset,vehicleOffset+499);
      if(error) throw error; vehicles.push(...(data||[]));
      if(!data||data.length<500) break; vehicleOffset+=500;
    }
    const all = []; let offset=0;
    while (activeEmpresaId) {
      let query = supabase.from('fleet_endorsements').select('*, policy_documents(nome_arquivo, storage_path)').eq('empresa_id',activeEmpresaId).order('created_at',{ascending:false});
      if(policyId) query=query.eq('policy_id',policyId);
      const {data,error}=await query.range(offset,offset+499); if(error) throw error;
      all.push(...(data || []).map(e => ({...e,fleet_endorsement_vehicles:vehicles.filter(v=>v.endorsement_id===e.id)}))); if(!data || data.length<500) break; offset+=500;
    }
    return all;
  }});
  const policies = options.data || [];
  const filtered = useMemo(() => (records.data || []).filter(e => {
    const p = policies.find(p => p.id===e.policy_id);
    const haystack = [e.numero,e.tipo,p?.numero_apolice,p?.segurado,...e.fleet_endorsement_vehicles.flatMap(v => [v.placa,v.chassi,v.modelo])].join(' ').toLowerCase();
    const identifierMatch = e.fleet_endorsement_vehicles.some(v => [v.placa,v.chassi].some(id => normalizeIdentifier(id).includes(normalizeIdentifier(search))));
    return (status==='todos'||endorsementClassification(e)===status) && (filterPolicy==='todas'||e.policy_id===filterPolicy) && (!search || haystack.includes(search.toLowerCase()) || identifierMatch);
  }),[records.data,policies,search,status,filterPolicy]);
  const exportCsv = () => {
    const rows = [['Endosso','Apólice','Situação','Ação','Marca','Modelo','Placa','Chassi','Ano fabricação','Ano modelo','Valor'],...filtered.flatMap(e => {
      const vehicles=e.fleet_endorsement_vehicles; const p=policies.find(p=>p.id===e.policy_id);
      return (vehicles.length ? vehicles : [null]).map(v => [e.numero,p?.numero_apolice || '',endorsementClassification(e)==='endossos'?'Endossos':'Em emissão',v?.acao || '',v?.marca || '',v?.modelo || '',v?.placa || '',v?.chassi || '',v?.ano_fabricacao ?? '',v?.ano_modelo ?? '',e.valor ?? '']);
    })];
    const safe=(s:unknown)=>{const text=String(s);return /^[=+@\-]/.test(text)?`'${text}`:text;};
    const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(c=>`"${safe(c).replace(/"/g,'""')}"`).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='endossos.csv';link.click();URL.revokeObjectURL(url);
  };
  const download = async (path:string,name:string) => { try {await downloadDocumentFile(path,name,'pdfs');}catch(e){toast({title:'Documento indisponível',description:e instanceof Error?e.message:'Não foi possível baixar.',variant:'destructive'});} };
  if (!activeEmpresaId) return <p className="py-10 text-muted-foreground">Selecione uma empresa para consultar endossos.</p>;
  return <div className="space-y-5">
    <header className="flex flex-wrap justify-between items-start gap-4"><div><div className="flex items-center gap-2 text-primary"><BrandIcon name="endorsement" /><h2 className="text-xl font-semibold text-foreground">Endossos</h2></div><p className="text-sm text-muted-foreground mt-1">{activeEmpresaName}</p></div><div className="flex gap-2"><Button variant="outline" title="Exportar todos os resultados filtrados" onClick={exportCsv} disabled={!filtered.length}><BrandIcon name="download" />CSV</Button><Button onClick={()=>setShowImport(true)} disabled={options.isPending||!policies.length}><BrandIcon name="upload" />Importar endosso</Button></div></header>
    <div className="grid grid-cols-2 sm:grid-cols-4 border-y divide-x py-5">
      {[['Total de documentos',records.data?.length],['Endossos',records.data?.filter(e=>endorsementClassification(e)==='endossos').length],['Em emissão',records.data?.filter(e=>endorsementClassification(e)==='em_emissao').length],['Veículos · histórico',records.data?.reduce((sum,e)=>sum+e.fleet_endorsement_vehicles.length,0)]].map(([label,value])=><div key={String(label)} className="px-4 first:pl-0"><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-semibold mt-1 tabular-nums">{records.isPending?'—':value ?? '—'}</p></div>)}
    </div>
    {(records.error||options.error) && <div role="alert" className="border-l-2 border-destructive pl-3 text-sm"><p className="text-destructive">Não foi possível consultar os endossos.</p><Button variant="link" onClick={()=>{records.refetch();options.refetch();}}>Tentar novamente</Button></div>}
    <div className="flex flex-wrap gap-3"><div className="relative flex-1 min-w-52"><BrandIcon name="search" className="absolute left-3 top-2.5 text-muted-foreground" /><Input aria-label="Buscar endossos" className="pl-10" placeholder="Endosso, apólice, placa ou chassi" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} /></div><Select value={status} onValueChange={v=>{setStatus(v);setPage(0);}}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todas as situações</SelectItem><SelectItem value="endossos">Endossos</SelectItem><SelectItem value="em_emissao">Em emissão</SelectItem></SelectContent></Select>{!policyId&&<Select value={filterPolicy} onValueChange={v=>{setFilterPolicy(v);setPage(0);}}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todas">Todas as apólices</SelectItem>{policies.map(p=><SelectItem key={p.id} value={p.id}>{p.numero_apolice||'Sem número'}</SelectItem>)}</SelectContent></Select>}</div>
    {records.isPending?<div className="space-y-3">{[1,2,3].map(i=><Skeleton key={i} className="h-14 w-full"/>)}</div>:<div className="overflow-x-auto border-b"><table className="w-full text-sm"><thead className="bg-muted/50"><tr>{['Endosso / motivo','Apólice principal','Situação','Vigência','Veículos','Valor',''].map((h,i)=><th key={i} className="py-3 px-3 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{filtered.slice(page*20,page*20+20).map(e=>{const p=policies.find(p=>p.id===e.policy_id);return <tr key={e.id} className="border-t hover:bg-muted/30"><td className="p-3"><Button variant="link" className="h-auto p-0" onClick={()=>setExpanded(expanded===e.id?null:e.id)}>{e.numero}</Button><p className="text-xs text-muted-foreground mt-1">{e.tipo||'Tipo não informado'}</p>{expanded===e.id&&<div className="py-3 space-y-2 min-w-60">{e.fleet_endorsement_vehicles.map(v=><div key={v.id} className="border-l-2 border-border pl-3"><p className="font-medium">{v.placa||v.chassi} · {v.acao==='inclusao'?'Inclusão':'Exclusão'}</p><p className="text-xs text-muted-foreground">{[v.marca,v.modelo].filter(Boolean).join(' ')||'Modelo não informado'} · {v.ano_fabricacao||'—'}/{v.ano_modelo||'—'}</p><p className="text-xs text-muted-foreground">Chassi {v.chassi||'não informado'}</p></div>)}{e.observacoes&&<p className="text-xs text-muted-foreground">{e.observacoes}</p>}</div>}</td><td className="p-3 whitespace-nowrap">{p?.numero_apolice||'Não disponível'}<p className="text-xs text-muted-foreground">{p?.segurado}</p></td><td className="p-3"><Badge variant={endorsementClassification(e)==='endossos'?'default':'secondary'} className="whitespace-nowrap">{endorsementClassification(e)==='endossos'?'Endossos':'Em emissão'}</Badge></td><td className="p-3 whitespace-nowrap">{date(e.inicio_vigencia)}</td><td className="p-3 tabular-nums">{e.fleet_endorsement_vehicles.length}</td><td className="p-3 whitespace-nowrap tabular-nums">{money(e.valor)}</td><td className="p-3">{e.policy_documents&&<Button variant="ghost" size="icon" title="Baixar documento original" onClick={()=>download(e.policy_documents.storage_path,e.policy_documents.nome_arquivo)}><BrandIcon name="document" /></Button>}</td></tr>;})}</tbody></table>{filtered.length===0&&!records.error&&<div className="py-16 text-center"><BrandIcon name="endorsement" className="mx-auto size-8 text-muted-foreground"/><p className="font-medium mt-3">Nenhum endosso encontrado</p></div>}</div>}
    {filtered.length>20&&<div className="flex justify-end gap-3 items-center"><span className="text-xs text-muted-foreground">{filtered.length} resultados · página {page+1}</span><Button variant="outline" size="sm" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Anterior</Button><Button variant="outline" size="sm" disabled={(page+1)*20>=filtered.length} onClick={()=>setPage(p=>p+1)}>Próxima</Button></div>}
    {showImport&&<EndorsementImportDialog policies={policies} initialPolicyId={policyId} onClose={()=>setShowImport(false)} />}
  </div>;
}