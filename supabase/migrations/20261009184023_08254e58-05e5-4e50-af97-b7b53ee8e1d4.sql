CREATE OR REPLACE FUNCTION public.confirm_fleet_endorsement(p_empresa_id uuid, p_policy_id uuid, p_document jsonb, p_data jsonb)
 RETURNS uuid LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE eid uuid; did uuid; v jsonb; matched uuid; matches integer; action text; plate text; chassis text; seen text[] := ARRAY[]::text[]; identity_key text; doc_status text; owner_id uuid; installment jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_memberships WHERE user_id=auth.uid() AND empresa_id=p_empresa_id) THEN RAISE EXCEPTION 'Sem acesso à empresa selecionada'; END IF;
 SELECT user_id INTO owner_id FROM public.policies WHERE id=p_policy_id;
 IF owner_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_memberships WHERE user_id=owner_id AND empresa_id=p_empresa_id) THEN RAISE EXCEPTION 'Apólice não pertence à empresa selecionada'; END IF;
 IF nullif(trim(p_data->>'numero'),'') IS NULL THEN RAISE EXCEPTION 'Informe o número do endosso'; END IF;
 doc_status := p_data->>'status';
 IF doc_status NOT IN ('emitido','em_emissao') OR doc_status IS NULL THEN RAISE EXCEPTION 'Situação inválida'; END IF;
 IF p_document->>'storage_path' NOT LIKE auth.uid()::text || '/endossos/%' OR nullif(p_document->>'file_hash','') IS NULL THEN RAISE EXCEPTION 'Documento inválido'; END IF;
 IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='pdfs' AND name=p_document->>'storage_path') THEN RAISE EXCEPTION 'Documento não encontrado'; END IF;
 IF jsonb_typeof(p_data->'veiculos') <> 'array' OR jsonb_typeof(p_data->'parcelas') <> 'array' THEN RAISE EXCEPTION 'Dados de veículos ou parcelas inválidos'; END IF;
 INSERT INTO public.policy_documents(policy_id,user_id,tipo,nome_arquivo,storage_path,tamanho_bytes,valor) VALUES(p_policy_id,owner_id,'endosso',p_document->>'nome_arquivo',p_document->>'storage_path',(p_document->>'tamanho_bytes')::integer,CASE WHEN doc_status='emitido' THEN nullif(p_data->>'valor','')::numeric ELSE NULL END) RETURNING id INTO did;
 INSERT INTO public.fleet_endorsements(empresa_id,policy_id,document_id,user_id,numero,status,tipo,seguradora,emissao,inicio_vigencia,valor,observacoes,file_hash,parcelas,document_kind) VALUES(p_empresa_id,p_policy_id,did,auth.uid(),trim(p_data->>'numero'),doc_status,p_data->>'tipo',p_data->>'seguradora',nullif(p_data->>'emissao','')::date,nullif(p_data->>'inicio_vigencia','')::date,nullif(p_data->>'valor','')::numeric,p_data->>'observacoes',p_document->>'file_hash',p_data->'parcelas',p_data->>'document_kind') RETURNING id INTO eid;
 FOR v IN SELECT value FROM jsonb_array_elements(p_data->'veiculos') LOOP
 action:=v->>'acao'; plate:=nullif(upper(regexp_replace(coalesce(v->>'placa',''),'[^a-zA-Z0-9]','','g')),''); chassis:=nullif(upper(regexp_replace(coalesce(v->>'chassi',''),'[^a-zA-Z0-9]','','g')),''); matched:=NULL; matches:=0;
 -- Provisional plates for brand-new vehicles (e.g. ADB0000) are not identities.
 IF plate ~ '^[A-Z]{3}0000$' THEN plate:=NULL; END IF;
 IF action NOT IN ('inclusao','exclusao') OR action IS NULL OR (plate IS NULL AND chassis IS NULL) THEN RAISE EXCEPTION 'Informe ação e placa ou chassi de cada veículo'; END IF;
 IF plate IS NOT NULL AND plate !~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$' THEN RAISE EXCEPTION 'Placa inválida: %',plate; END IF;
 identity_key:=coalesce(chassis,plate);
 IF identity_key=ANY(seen) THEN RAISE EXCEPTION 'Veículo repetido no endosso: %',identity_key; END IF; seen:=array_append(seen,identity_key);
 -- Chassis first (documents may truncate it), then plate.
 IF chassis IS NOT NULL THEN
  SELECT count(*),(array_agg(id))[1] INTO matches,matched FROM public.frota_veiculos WHERE empresa_id=p_empresa_id AND nullif(chassi,'') IS NOT NULL AND (upper(regexp_replace(chassi,'[^a-zA-Z0-9]','','g'))=chassis OR (length(chassis)>=8 AND upper(regexp_replace(chassi,'[^a-zA-Z0-9]','','g')) LIKE chassis||'%'));
  IF matches>1 THEN RAISE EXCEPTION 'Vínculo ambíguo para chassi: %',chassis; END IF;
 END IF;
 IF matched IS NULL AND plate IS NOT NULL THEN
  SELECT count(*),(array_agg(id))[1] INTO matches,matched FROM public.frota_veiculos WHERE empresa_id=p_empresa_id AND upper(regexp_replace(coalesce(placa,''),'[^a-zA-Z0-9]','','g'))=plate;
  IF matches>1 THEN RAISE EXCEPTION 'Vínculo ambíguo para placa: %',plate; END IF;
  IF matched IS NOT NULL AND chassis IS NOT NULL AND EXISTS(SELECT 1 FROM public.frota_veiculos f WHERE f.id=matched AND nullif(f.chassi,'') IS NOT NULL AND upper(regexp_replace(f.chassi,'[^a-zA-Z0-9]','','g')) NOT LIKE chassis||'%' AND chassis NOT LIKE upper(regexp_replace(f.chassi,'[^a-zA-Z0-9]','','g'))||'%') THEN RAISE EXCEPTION 'Placa % já pertence a outro chassi na frota',plate; END IF;
 END IF;
 IF doc_status='emitido' THEN
  IF action='exclusao' THEN
   IF matched IS NULL THEN RAISE EXCEPTION 'Veículo excluído não encontrado na frota: %',identity_key; END IF;
   UPDATE public.frota_veiculos SET status_seguro='sem_seguro',updated_at=now() WHERE id=matched AND empresa_id=p_empresa_id;
  ELSIF matched IS NULL THEN
   INSERT INTO public.frota_veiculos(empresa_id,placa,chassi,marca,modelo,ano_fabricacao,ano_modelo,status_seguro,created_by) VALUES(p_empresa_id,plate,chassis,v->>'marca',v->>'modelo',nullif(v->>'ano_fabricacao','')::integer,nullif(v->>'ano_modelo','')::integer,'segurado',auth.uid()) RETURNING id INTO matched;
  ELSE
   UPDATE public.frota_veiculos SET status_seguro='segurado',placa=coalesce(plate,placa),chassi=CASE WHEN chassis IS NOT NULL AND length(chassis)>length(coalesce(chassi,'')) THEN chassis ELSE chassi END,marca=coalesce(nullif(v->>'marca',''),marca),modelo=coalesce(nullif(v->>'modelo',''),modelo),ano_fabricacao=coalesce(nullif(v->>'ano_fabricacao','')::integer,ano_fabricacao),ano_modelo=coalesce(nullif(v->>'ano_modelo','')::integer,ano_modelo),updated_at=now() WHERE id=matched AND empresa_id=p_empresa_id;
  END IF;
 END IF;
 INSERT INTO public.fleet_endorsement_vehicles(endorsement_id,empresa_id,vehicle_id,acao,placa,chassi,marca,modelo,ano_fabricacao,ano_modelo) VALUES(eid,p_empresa_id,matched,action,plate,chassis,v->>'marca',v->>'modelo',nullif(v->>'ano_fabricacao','')::integer,nullif(v->>'ano_modelo','')::integer);
 END LOOP;
 FOR installment IN SELECT value FROM jsonb_array_elements(p_data->'parcelas') LOOP
 IF doc_status='emitido' AND nullif(installment->>'vencimento','') IS NOT NULL AND nullif(installment->>'valor','') IS NOT NULL AND nullif(installment->>'numero','') IS NOT NULL THEN
 INSERT INTO public.endosso_parcelas(endosso_id,numero_parcela,valor,vencimento,status) VALUES(did,(installment->>'numero')::integer,(installment->>'valor')::numeric,(installment->>'vencimento')::date,CASE WHEN (installment->>'paga')::boolean IS TRUE THEN 'pago' WHEN (installment->>'vencimento')::date < current_date THEN 'vencido' ELSE 'a vencer' END);
 END IF;
 END LOOP;
 RETURN eid;
END $function$;