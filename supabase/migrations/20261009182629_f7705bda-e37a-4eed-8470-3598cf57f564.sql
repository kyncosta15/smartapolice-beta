ALTER TABLE public.fleet_endorsements ADD COLUMN IF NOT EXISTS document_kind text;
CREATE OR REPLACE FUNCTION public.validate_endorsement_document_kind() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 IF NEW.document_kind IS NOT NULL AND NEW.document_kind NOT IN ('proposta','endosso','calculo') THEN RAISE EXCEPTION 'Tipo de documento inválido'; END IF;
 IF NEW.document_kind IN ('proposta','calculo') AND NEW.status = 'emitido' THEN RAISE EXCEPTION 'Propostas e cálculos não confirmam emissão'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER validate_endorsement_document_kind BEFORE INSERT OR UPDATE ON public.fleet_endorsements FOR EACH ROW EXECUTE FUNCTION public.validate_endorsement_document_kind();
DO $$ DECLARE definition text; updated text; BEGIN
 SELECT pg_get_functiondef('public.confirm_fleet_endorsement(uuid,uuid,jsonb,jsonb)'::regprocedure) INTO definition;
 updated := replace(definition,'file_hash,parcelas) VALUES','file_hash,parcelas,document_kind) VALUES');
 updated := replace(updated, 'p_data->''parcelas'') RETURNING id INTO eid', 'p_data->''parcelas'',p_data->>''document_kind'') RETURNING id INTO eid');
 IF updated = definition OR position('parcelas,document_kind) VALUES' in updated) = 0 OR position('p_data->>''document_kind'') RETURNING id INTO eid' in updated) = 0 THEN RAISE EXCEPTION 'Confirmação incompatível: nenhuma alteração aplicada'; END IF;
 EXECUTE updated;
END; $$;