DO $migration$
DECLARE
  definition text;
  number_check text := $check$ IF nullif(p_data->>'numero_apolice','') IS NOT NULL AND regexp_replace(p_data->>'numero_apolice','[^a-zA-Z0-9]','','g') <> (SELECT regexp_replace(numero_apolice,'[^a-zA-Z0-9]','','g') FROM public.policies WHERE id=p_policy_id) THEN RAISE EXCEPTION 'Número da apólice do documento diverge da apólice selecionada'; END IF;$check$;
BEGIN
  SELECT pg_get_functiondef('public.confirm_fleet_endorsement(uuid,uuid,jsonb,jsonb)'::regprocedure) INTO definition;
  IF strpos(definition, number_check) = 0 THEN
    RAISE EXCEPTION 'Validação esperada não encontrada; nenhuma alteração aplicada';
  END IF;
  EXECUTE replace(definition, number_check, ' -- The explicitly selected policy defines the link; its document number is informational.');
END;
$migration$;