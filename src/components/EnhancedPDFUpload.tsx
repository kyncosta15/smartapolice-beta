
import React, { useCallback, useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Clock } from 'lucide-react';
import { Card } from "@/components/ui/card";
import { BrandIcon } from '@/components/ui/brand-icon';
import { Button } from "@/components/ui/button";
import { ParsedPolicyData } from '@/utils/policyDataParser';
import { useToast } from '@/hooks/use-toast';
import { useFileStatusManager } from '@/hooks/useFileStatusManager';
import { FileProcessor } from '@/services/fileProcessor';
import { DuplicateInfo } from '@/services/processors/batchFileProcessor';
import { FileStatusList } from './FileStatusList';
import { EnhancedPDFUploadProps } from '@/types/pdfUpload';
import { useAuth } from '@/contexts/AuthContext';
import { DuplicatePolicyNotification } from './DuplicatePolicyNotification';

export function EnhancedPDFUpload({ onPolicyExtracted, onUploadComplete }: EnhancedPDFUploadProps) {
  const { 
    fileStatuses, 
    updateFileStatus, 
    removeFileStatus, 
    getActiveFiles, 
    getProcessingCount 
  } = useFileStatusManager();
  
  const { toast } = useToast();
  const { user } = useAuth();
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [duplicateInfo, setDuplicateInfo] = useState<DuplicateInfo | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  // DEBUG: Log sempre que duplicateInfo mudar
  useEffect(() => {
    console.log('🔔🔔🔔 STATE duplicateInfo MUDOU:', duplicateInfo);
    if (duplicateInfo) {
      console.log('✅✅✅ DUPLICATA INFO SETADA NO STATE:', {
        policyNumber: duplicateInfo.policyNumber,
        policyId: duplicateInfo.policyId,
        policyName: duplicateInfo.policyName
      });
    }
  }, [duplicateInfo]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (!acceptedFiles || acceptedFiles.length === 0) {
      console.warn("Nenhum arquivo foi selecionado.");
      return;
    }

    // VERIFICAÇÃO CRÍTICA: Usuário deve estar autenticado
    if (!user?.id) {
      console.error("❌ Usuário não autenticado:", { user });
      toast({
        title: "❌ Erro de Autenticação",
        description: "Você precisa estar logado para fazer upload de arquivos. Faça login e tente novamente.",
        variant: "destructive",
      });
      return;
    }

    console.log(`📁 ${acceptedFiles.length} arquivo(s) selecionado(s)`);
    setSelectedFiles(prev => [...prev, ...acceptedFiles]);
    
    toast({
      title: "✅ Arquivos Adicionados",
      description: `${acceptedFiles.length} arquivo(s) pronto(s) para envio`,
    });
  }, [toast, user?.id]);

  const handleSendFiles = useCallback(async () => {
    console.log('🖱️🖱️🖱️ BOTÃO PROCESSAR CLICADO!');
    console.log('📦 selectedFiles:', selectedFiles);
    console.log('📊 Quantidade de arquivos:', selectedFiles.length);
    
    if (selectedFiles.length === 0) {
      console.warn('⚠️ Nenhum arquivo selecionado');
      toast({
        title: "⚠️ Nenhum Arquivo",
        description: "Selecione pelo menos um arquivo antes de enviar.",
        variant: "destructive",
      });
      return;
    }

    if (!user?.id) {
      console.error("❌ Usuário não autenticado:", { user });
      toast({
        title: "❌ Erro de Autenticação",
        description: "Você precisa estar logado para fazer upload de arquivos.",
        variant: "destructive",
      });
      return;
    }

    console.log(`🚀🚀🚀 INICIANDO PROCESSAMENTO DE ${selectedFiles.length} ARQUIVO(S)`);
    console.log(`👤 User ID autenticado:`, user.id);
    console.log(`📧 User email:`, user.email);
    
    setIsProcessingBatch(true);

    try {
      const fileProcessor = new FileProcessor(
        updateFileStatus,
        removeFileStatus,
        user.id,
        onPolicyExtracted,
        toast,
        (info) => {
          console.log('🔔 CALLBACK DE DUPLICATA CHAMADO!');
          console.log('📋 Info recebida:', info);
          setDuplicateInfo(info);
        }
      );

      console.log(`🚀 Processando ${selectedFiles.length} arquivos via webhook`);
      
      const allResults = await fileProcessor.processMultipleFiles(selectedFiles, user.email);
      
      console.log(`🎉 Processamento completo! ${allResults.length} apólices extraídas e salvas`);

      if (allResults.length > 0) {
        toast({
          title: "🎉 Upload Concluído com Sucesso",
          description: `${allResults.length} apólice(s) foram processadas e salvas no seu perfil`,
        });
        setSelectedFiles([]); // Limpar arquivos após sucesso

        try {
          await onUploadComplete?.({ policies: allResults });
        } catch (callbackError) {
          console.error('❌ Erro ao concluir fluxo pós-upload:', callbackError);
        }
      } else {
        toast({
          title: "⚠️ Nenhuma Apólice Processada",
          description: "Não foi possível extrair dados dos arquivos enviados.",
          variant: "destructive",
        });
      }

    } catch (error) {
      console.error('❌ Erro no processamento:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      
      toast({
        title: "❌ Erro no Processamento",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsProcessingBatch(false);
      console.log('🏁 Processamento finalizado');
    }
  }, [selectedFiles, toast, user?.id, user?.email, updateFileStatus, removeFileStatus, onPolicyExtracted, onUploadComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxFiles: 10,
    multiple: true,
    disabled: isProcessingBatch || !user?.id,
    noClick: selectedFiles.length > 0, // Desabilitar click se já houver arquivos
  });

  const activeFiles = getActiveFiles();
  const processingCount = getProcessingCount();

  const header = (
    <div className="mb-5">
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-foreground">Upload de Apólices</h1>
      <p className="mt-1 text-sm text-muted-foreground">Envie os PDFs das apólices para extração automática dos dados</p>
    </div>
  );

  // Mostrar aviso se usuário não estiver autenticado
  if (!user?.id) {
    return (
      <div className="w-full">
        {header}
        <Card className="p-8 text-center">
          <p className="font-semibold text-warn">Você precisa estar logado para fazer upload de arquivos.</p>
          <p className="mt-1 text-sm text-muted-foreground">Faça login na sua conta para começar a importar suas apólices.</p>
        </Card>
      </div>
    );
  }

  // Etapa atual do fluxo (apenas apresentação do estado que já existe)
  const stepIndex = isProcessingBatch ? 1 : activeFiles.length > 0 ? 2 : 0;
  const steps = ['Enviar arquivo', 'Leitura automática', 'Resultado'];
  const reads = ['Seguradora', 'Número da apólice', 'Segurado e documento', 'Vigência', 'Prêmio e parcelas'];

  return (
    <div className="w-full">
      {header}

      <ol className="mb-4 flex gap-1.5 overflow-x-auto" aria-label="Etapas do envio">
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={index === stepIndex ? 'step' : undefined}
            className={`min-w-[110px] flex-1 border-t-[3px] pt-2 text-xs ${
              index <= stepIndex ? 'border-primary font-semibold text-foreground' : 'border-track text-muted-foreground'
            }`}
          >
            {label}
          </li>
        ))}
      </ol>

      {isProcessingBatch ? (
        /* Leitura automática: um único bloco durante o processamento */
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-3.5">
            <BrandIcon name="document" className="size-[30px] text-primary" />
            <div className="min-w-[160px] flex-1">
              <b className="block font-semibold text-foreground">
                Processando {selectedFiles.length} {selectedFiles.length === 1 ? 'arquivo' : 'arquivos'}
              </b>
              <small className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Estimativa: até 10 min
              </small>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-track">
                <div className="boot-bar-fill h-full rounded-full bg-primary" />
              </div>
            </div>
          </div>
          <ul className="mt-3.5">
            {selectedFiles.map((file, idx) => (
              <li key={idx} className="flex items-center justify-between gap-2.5 border-t border-border py-2.5 text-sm">
                <span className="min-w-0 truncate text-foreground">{file.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB · lendo…</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 min-[901px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div>
            {/* Upload Area */}
            <div
              {...getRootProps()}
              className={`group flex min-h-[280px] flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed bg-card p-[30px] text-center transition-colors motion-reduce:transition-none min-[901px]:min-h-[340px] ${
                selectedFiles.length > 0 ? 'cursor-default border-border' : 'cursor-pointer border-primary/30 hover:border-primary hover:bg-soft'
              } ${isDragActive ? 'border-primary bg-soft' : ''}`}
            >
              <input {...getInputProps()} multiple />
              <span
                aria-hidden="true"
                className={`relative mb-2 block h-20 w-16 rounded-lg border border-border bg-card shadow-[0_10px_24px_rgba(20,40,100,.12)] transition-transform duration-300 motion-reduce:transition-none ${
                  selectedFiles.length === 0 ? 'group-hover:-translate-y-1.5 group-hover:-rotate-3' : ''
                }`}
              >
                <span className="absolute inset-x-2.5 top-4 h-9 bg-[repeating-linear-gradient(hsl(var(--track))_0_4px,transparent_4px_10px)]" />
                <span className="absolute -left-2 bottom-2.5 rounded bg-primary px-[7px] py-0.5 text-[10px] font-semibold tracking-[0.06em] text-primary-foreground">PDF</span>
              </span>
              <h2 className="text-xl font-semibold text-foreground">
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} arquivo(s) selecionado(s)`
                  : isDragActive
                    ? 'Solte os arquivos aqui'
                    : 'Solte os PDFs das apólices aqui'}
              </h2>
              {selectedFiles.length === 0 && (
                <>
                  <p className="text-sm text-muted-foreground">ou clique para escolher no computador</p>
                  <p className="text-xs text-muted-foreground">Máximo de 10 arquivos • Apenas PDF</p>
                </>
              )}
            </div>

            {/* Selected Files List */}
            {selectedFiles.length > 0 && (
              <Card className="mt-3.5 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">{selectedFiles.length} arquivo(s) pronto(s)</p>
                  <button onClick={() => setSelectedFiles([])} className="text-xs text-muted-foreground underline hover:text-bad">
                    Limpar
                  </button>
                </div>

                <ul className="mt-2 max-h-48 overflow-y-auto">
                  {selectedFiles.map((file, idx) => (
                    <li key={idx} className="flex items-center gap-3 border-t border-border py-2.5">
                      <BrandIcon name="document" className="size-[18px] text-primary" />
                      <p className="min-w-0 flex-1 truncate text-sm text-foreground">{file.name}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        aria-label={`Remover ${file.name}`}
                        className="grid size-7 place-items-center rounded-lg text-lg leading-none text-muted-foreground transition-colors hover:bg-bad-bg hover:text-bad"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex justify-end">
                  <Button onClick={handleSendFiles} className="w-full sm:w-auto">
                    <BrandIcon name="uploadSimple" className="size-4" />
                    Processar {selectedFiles.length} Arquivo(s)
                  </Button>
                </div>
              </Card>
            )}

            {/* File Status List - apenas quando não está processando */}
            {activeFiles.length > 0 && <FileStatusList fileStatuses={fileStatuses} activeFiles={activeFiles} />}
          </div>

          <Card className="self-start p-5">
            <h2 className="text-base font-semibold text-foreground">O que a leitura identifica</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Os dados são extraídos automaticamente do PDF</p>
            <ul className="mt-3.5">
              {reads.map((item) => (
                <li key={item} className="border-t border-border py-2.5 text-sm text-muted-foreground">
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
