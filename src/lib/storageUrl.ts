import { supabase } from "@/integrations/supabase/client";

type StorageReference = {
  bucket: string;
  path: string;
};

export function parseStorageReference(urlOrPath: string, fallbackBucket?: string): StorageReference | null {
  if (!urlOrPath) return null;

  const withoutQuery = urlOrPath.split("?")[0];
  const storageMatch = withoutQuery.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)$/);

  if (storageMatch) {
    return {
      bucket: storageMatch[1],
      path: decodeURIComponent(storageMatch[2]),
    };
  }

  if (fallbackBucket) {
    return {
      bucket: fallbackBucket,
      path: decodeURIComponent(urlOrPath.replace(/^\/+/, "")),
    };
  }

  return null;
}

export async function downloadDocumentBlob(urlOrPath: string, fallbackBucket?: string): Promise<Blob> {
  const reference = parseStorageReference(urlOrPath, fallbackBucket);

  if (!reference) {
    throw new Error("Referência de arquivo inválida");
  }

  const { data, error } = await supabase.storage
    .from(reference.bucket)
    .download(reference.path);

  if (error || !data) {
    throw error || new Error("Arquivo não encontrado no Storage");
  }

  return data;
}

export async function downloadDocumentFile(
  urlOrPath: string,
  fileName: string,
  fallbackBucket?: string
): Promise<void> {
  const blob = await downloadDocumentBlob(urlOrPath, fallbackBucket);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName || "documento";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

/**
 * Convert a stored URL (legacy public URL) or a bucket+path into a short-lived
 * signed URL. Required after fleet-documents / frotas_docs / documents buckets
 * were made private for security.
 */
export async function getSignedDocumentUrl(
  urlOrPath: string,
  fallbackBucket?: string,
  expiresInSeconds = 600
): Promise<string> {
  if (!urlOrPath) return "";

  // Already a signed URL — return as-is
  if (urlOrPath.includes("/storage/v1/object/sign/")) return urlOrPath;

  const reference = parseStorageReference(urlOrPath, fallbackBucket);
  if (!reference) return urlOrPath; // not a storage url, return original

  const { data, error } = await supabase.storage
    .from(reference.bucket)
    .createSignedUrl(reference.path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    console.error("Falha ao gerar signed URL:", error);
    return urlOrPath;
  }
  return data.signedUrl;
}
