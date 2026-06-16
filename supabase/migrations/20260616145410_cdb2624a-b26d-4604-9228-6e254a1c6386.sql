
-- 1) Remover duplicatas mantendo o mais antigo (menor created_at) de cada grupo
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY veiculo_id, nome_arquivo, tamanho_arquivo
           ORDER BY created_at ASC, id ASC
         ) AS rn
  FROM public.frota_documentos
  WHERE veiculo_id IS NOT NULL
    AND nome_arquivo IS NOT NULL
    AND tamanho_arquivo IS NOT NULL
)
DELETE FROM public.frota_documentos d
USING ranked r
WHERE d.id = r.id AND r.rn > 1;

-- 2) Índice único para impedir futuras duplicatas (parcial: só quando todos os campos existem)
CREATE UNIQUE INDEX IF NOT EXISTS frota_documentos_dedup_idx
ON public.frota_documentos (veiculo_id, nome_arquivo, tamanho_arquivo)
WHERE veiculo_id IS NOT NULL
  AND nome_arquivo IS NOT NULL
  AND tamanho_arquivo IS NOT NULL;
