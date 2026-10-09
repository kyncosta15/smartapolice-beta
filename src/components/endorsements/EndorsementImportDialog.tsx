import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { BrandIcon } from '@/components/ui/brand-icon';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { readEndorsementCsv, readEndorsementPdf } from '@/services/endorsementImport';
import { endorsementClassification, validateDraft, type EndorsementDraft, type EndorsementVehicle } from '@/types/endorsements';

export type PolicyOption = { id: string; numero_apolice: string | null; segurado: string | null; seguradora: string | null };
export function EndorsementImportDialog({ policies, initialPolicyId, onClose }: { policies: PolicyOption[]; initialPolicyId?: string; onClose: () => void }) {
  const { activeEmpresaId } = useTenant(); const { toast } = useToast(); const cache = useQueryClient();
  const [policyId, setPolicyId] = useState(initialPolicyId || ''); const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState(''); const [draft, setDraft] = useState<EndorsementDraft | null>(null);
  const [busy, setBusy] = useState(false); const [progress, setProgress] = useState(''); const [error, setError] = useState('');
  const [vehiclePage, setVehiclePage] = useState(0);
  const policy = policies.find(p => p.id === policyId);
  const update = (field: keyof EndorsementDraft, value: unknown) => setDraft(d => d ? { ...d, [field]: value } : d);
  const updateVehicle = (index: number, field: keyof EndorsementVehicle, value: unknown) => setDraft(d => d ? { ...d, veiculos:d.veiculos.map((v,i) => i === index ? {...v,[field]:value} : v) } : d);
  const analyze = async () => {
    if (!file || !activeEmpresaId || !policyId) return;
    setBusy(true); setError(''); setProgress('Lendo documento');
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('O limite é 20 MB por arquivo.');
      const result = file.name.toLowerCase().endsWith('.csv') ? await readEndorsementCsv(file) : await readEndorsementPdf(file,password,activeEmpresaId,policyId,setProgress);
      setPassword(''); setDraft(result); setVehiclePage(0);
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha na análise.'); }
    finally { setBusy(false); setProgress(''); }
  };
  const save = async () => {
    if (!draft || !file || !activeEmpresaId || !policy) return;
    const errors = validateDraft(draft, policy.numero_apolice);
    if (errors.length) { setError(errors.join(' ')); return; }
    setBusy(true); setError(''); setProgress('Confirmando importação');
    let uploadedPath: string | null = null;
    try {
      const { data: auth } = await supabase.auth.getUser(); if (!auth.user) throw new Error('Entre novamente para salvar.');
      const bytes = await file.arrayBuffer();
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b => b.toString(16).padStart(2,'0')).join('');
      const path = `${auth.user.id}/endossos/${crypto.randomUUID()}.${file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'pdf'}`;
      const { error: uploadError } = await supabase.storage.from('pdfs').upload(path,file,{ upsert:false });
      if (uploadError) throw uploadError; uploadedPath = path;
      const { error: commitError } = await supabase.rpc('confirm_fleet_endorsement', { p_empresa_id:activeEmpresaId,p_policy_id:policyId,p_document:{ storage_path:path,nome_arquivo:file.name,tamanho_bytes:file.size,file_hash:hash },p_data:JSON.parse(JSON.stringify(draft)) });
      if (commitError) throw new Error(commitError.code === '23505' ? 'Este documento ou endosso já foi importado.' : commitError.message);
      uploadedPath = null;
      await cache.invalidateQueries({ queryKey:['fleet-endorsements'] });
      await cache.invalidateQueries({ queryKey:['endorsement-policy-options'] });
      window.dispatchEvent(new Event('frota-data-updated'));
      toast({ title:'Endosso importado',description:draft.status === 'emitido' ? 'Alterações confirmadas na frota.' : endorsementClassification(draft) === 'endossos' ? 'Registrado em Endossos, sem confirmar cobertura.' : 'Registrado em emissão, sem alterar a cobertura.' });
      onClose();
    } catch (e) {
      if (uploadedPath) await supabase.storage.from('pdfs').remove([uploadedPath]);
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally { setBusy(false); setProgress(''); }
  };
  const field = (label:string, name:keyof EndorsementDraft, type='text') => <div className="space-y-1.5"><Label htmlFor={`endorsement-${name}`}>{label}</Label><Input id={`endorsement-${name}`} type={type} value={String(draft?.[name] ?? '')} placeholder="Campo não disponível" onChange={e => update(name, e.target.value === '' ? null : type === 'number' ? Number(e.target.value) : e.target.value)} /></div>;
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}><DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
    <DialogHeader><DialogTitle>{draft ? 'Conferir endosso' : 'Importar endosso'}</DialogTitle><DialogDescription>{policy?.numero_apolice ? `Apólice principal ${policy.numero_apolice}` : 'Apólice principal'}</DialogDescription></DialogHeader>
    {!draft ? <div className="space-y-5">
      <div className="space-y-2"><Label>Apólice principal</Label><Select value={policyId} onValueChange={setPolicyId} disabled={busy || Boolean(initialPolicyId)}><SelectTrigger><SelectValue placeholder="Selecionar apólice" /></SelectTrigger><SelectContent>{policies.map(p => <SelectItem key={p.id} value={p.id}>{p.numero_apolice || 'Sem número'} · {p.segurado || 'Sem segurado'}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-2"><Label htmlFor="endorsement-file">Documento PDF ou CSV</Label><Input id="endorsement-file" type="file" accept=".pdf,.csv" disabled={!policyId || busy} onChange={e => { setFile(e.target.files?.[0] || null); setError(''); }} /></div>
      <div className="space-y-2"><Label htmlFor="endorsement-password">Senha do PDF, se houver</Label><Input id="endorsement-password" type="password" autoComplete="off" value={password} disabled={busy} onChange={e => setPassword(e.target.value)} /></div>
    </div> : <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{field('Número do endosso','numero')}{field('Número da apólice','numero_apolice')}{field('Seguradora','seguradora')}{field('Emissão','emissao','date')}{field('Início de vigência','inicio_vigencia','date')}{field('Valor total (R$)','valor','number')}{field('Tipo / motivo','tipo')}<div className="space-y-1.5"><Label>Tipo de documento</Label><Select value={draft.document_kind || ''} onValueChange={v => setDraft(d => d ? {...d, document_kind: v as 'proposta' | 'endosso' | 'calculo', status: v === 'endosso' ? d.status : 'em_emissao'} : d)}><SelectTrigger><SelectValue placeholder="Selecionar tipo" /></SelectTrigger><SelectContent><SelectItem value="proposta">Proposta</SelectItem><SelectItem value="endosso">Endosso</SelectItem><SelectItem value="calculo">Cálculo</SelectItem></SelectContent></Select></div><div className="space-y-1.5"><Label>Classificação</Label><p className="text-sm py-2">{endorsementClassification(draft) === 'endossos' ? 'Endossos' : 'Em emissão'}</p></div><div className="space-y-1.5"><Label>Emissão confirmada</Label><Select disabled={draft.document_kind !== 'endosso'} value={draft.status} onValueChange={v => update('status',v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="em_emissao">Não confirmada</SelectItem><SelectItem value="emitido">Emitido</SelectItem></SelectContent></Select></div></div>
      <div className="space-y-2"><Label>Observações</Label><Textarea value={draft.observacoes || ''} placeholder="Campo não disponível" onChange={e => update('observacoes',e.target.value || null)} /></div>
      {draft.alertas.length > 0 && <div className="border-l-2 border-destructive pl-3 text-sm space-y-1">{draft.alertas.map((a,i) => <p key={i}>{a}</p>)}</div>}
      <section className="space-y-3"><div className="flex justify-between items-center"><h3 className="font-semibold">Veículos <span className="text-muted-foreground">{draft.veiculos.length}</span></h3><Button variant="outline" size="sm" onClick={() => { update('veiculos',[...draft.veiculos,{acao:'inclusao',placa:null,chassi:null,marca:null,modelo:null,ano_fabricacao:null,ano_modelo:null}]); setVehiclePage(Math.floor(draft.veiculos.length / 20)); }}>Adicionar veículo</Button></div>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted text-muted-foreground"><tr>{['Ação','Placa','Chassi','Marca','Modelo','Ano fabricação','Ano modelo',''].map((h,i) => <th key={i} className="p-2 text-left font-medium whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{draft.veiculos.slice(vehiclePage * 20,vehiclePage * 20 + 20).map((v,i) => { const index=vehiclePage*20+i; return <tr key={index} className="border-b"><td className="p-2 min-w-32"><Select value={v.acao} onValueChange={a => updateVehicle(index,'acao',a)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="inclusao">Inclusão</SelectItem><SelectItem value="exclusao">Exclusão</SelectItem></SelectContent></Select></td>{(['placa','chassi','marca','modelo','ano_fabricacao','ano_modelo'] as const).map(f => <td className="p-2 min-w-28" key={f}><Input aria-label={`${f} veículo ${index+1}`} value={v[f] ?? ''} type={f.startsWith('ano') ? 'number' : 'text'} onChange={e => updateVehicle(index,f,e.target.value === '' ? null : f.startsWith('ano') ? Number(e.target.value) : e.target.value)} /></td>)}<td><Button variant="ghost" size="sm" onClick={() => update('veiculos',draft.veiculos.filter((_,n) => n!==index))}>Remover</Button></td></tr>; })}</tbody></table></div>
      <div className="flex justify-end items-center gap-3"><Button variant="outline" size="sm" disabled={vehiclePage===0} onClick={() => setVehiclePage(p => p-1)}>Anterior</Button><span className="text-xs text-muted-foreground">{vehiclePage+1} / {Math.max(1,Math.ceil(draft.veiculos.length/20))}</span><Button variant="outline" size="sm" disabled={(vehiclePage+1)*20 >= draft.veiculos.length} onClick={() => setVehiclePage(p => p+1)}>Próxima</Button></div></section>
      <section className="space-y-3"><h3 className="font-semibold">Parcelas · {draft.parcelas.length}</h3>{draft.parcelas.map((p,i) => <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-3">{(['numero','valor','vencimento'] as const).map(f => <Input key={f} aria-label={`${f} parcela ${i+1}`} type={f==='vencimento' ? 'date':'number'} value={p[f] ?? ''} onChange={e => update('parcelas',draft.parcelas.map((a,n) => n===i ? {...a,[f]:e.target.value==='' ? null : f==='vencimento' ? e.target.value : Number(e.target.value)} : a))} />)}<Select value={p.paga===null ? 'ausente':p.paga ? 'sim':'nao'} onValueChange={v => update('parcelas',draft.parcelas.map((a,n) => n===i ? {...a,paga:v==='ausente' ? null:v==='sim'} : a))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ausente">Quitação não informada</SelectItem><SelectItem value="sim">Quitada</SelectItem><SelectItem value="nao">Não quitada</SelectItem></SelectContent></Select></div>)}</section>
    </div>}
    {error && <p role="alert" className="text-sm text-destructive border-l-2 border-destructive pl-3">{error}</p>}
    {progress && <p role="status" className="text-sm text-muted-foreground">{progress}</p>}
    <div className="flex justify-end gap-2 border-t pt-4"><Button variant="ghost" disabled={busy} onClick={() => draft ? setDraft(null) : onClose()}>{draft ? 'Voltar' : 'Cancelar'}</Button><Button disabled={busy || !file || !policyId} onClick={draft ? save : analyze}><BrandIcon name={draft ? 'protection' : 'upload'} />{draft ? 'Confirmar importação' : 'Analisar documento'}</Button></div>
  </DialogContent></Dialog>;
}