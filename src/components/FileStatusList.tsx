
import React from 'react';
import { Progress } from "@/components/ui/progress";
import { RefreshCw, CheckCircle, AlertCircle, File } from 'lucide-react';
import { FileProcessingStatus } from '@/types/pdfUpload';

interface FileStatusListProps {
  fileStatuses: FileProcessingStatus;
  activeFiles: string[];
}

export function FileStatusList({ fileStatuses, activeFiles }: FileStatusListProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'uploading':
      case 'processing':
        return <RefreshCw className="h-4 w-4 animate-spin text-primary" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-ok" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-bad" />;
      default:
        return <File className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const shouldShowSubtitle = (status: string, message: string) => {
    // Não mostrar subtítulo quando o status for 'completed' e contiver informações sobre seguradora
    if (status === 'completed' && message.includes('–')) {
      return false;
    }
    return true;
  };

  if (activeFiles.length === 0) {
    return null;
  }

  return (
    <div className="mt-6 space-y-4">
      <h4 className="text-sm font-medium text-foreground">
        Status do Processamento ({activeFiles.length})
      </h4>
      
      {activeFiles.map((fileName) => {
        const fileStatus = fileStatuses[fileName];
        return (
          <div key={fileName} className="border border-border rounded-lg p-4 bg-card">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-3">
                {getStatusIcon(fileStatus.status)}
                <div>
                  <p className="text-sm font-medium text-foreground">{fileName}</p>
                  {shouldShowSubtitle(fileStatus.status, fileStatus.message) && (
                    <p className="text-xs text-muted-foreground">{fileStatus.message}</p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">{fileStatus.progress}%</p>
              </div>
            </div>
            <Progress value={fileStatus.progress} className="mt-2" />
          </div>
        );
      })}
    </div>
  );
}
