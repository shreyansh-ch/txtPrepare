export const MAX_FILE_BYTES = 14 * 1024 * 1024; // 14 MB per file
export const MAX_TOTAL_BYTES = 14 * 1024 * 1024; // 14 MB combined
export const MAX_TOTAL_FILES = 30;
export const MAX_TITLE_LENGTH = 120;
export const MAX_IMAGE_LONG_SIDE = 2000;
export const JPEG_QUALITY = 0.8;

export type UploadFileKind = 'pdf' | 'photo' | 'heic' | 'unsupported';

export interface FileLike {
  name: string;
  type: string;
  size: number;
}

const PDF_EXTENSIONS = new Set(['.pdf']);
const RESIZABLE_PHOTO_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const HEIC_EXTENSIONS = new Set(['.heic', '.heif']);

function getFileExtension(fileName: string): string {
  const lower = fileName.trim().toLowerCase();
  const lastDot = lower.lastIndexOf('.');
  return lastDot >= 0 ? lower.slice(lastDot) : '';
}

export function classifyUploadFile(file: Pick<FileLike, 'name' | 'type'>): UploadFileKind {
  const mime = (file.type || '').trim().toLowerCase();
  const ext = getFileExtension(file.name);

  if (mime === 'application/pdf' || PDF_EXTENSIONS.has(ext)) {
    return 'pdf';
  }
  if (
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    mime === 'image/heic-sequence' ||
    mime === 'image/heif-sequence' ||
    HEIC_EXTENSIONS.has(ext)
  ) {
    return 'heic';
  }
  if (
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/webp' ||
    RESIZABLE_PHOTO_EXTENSIONS.has(ext)
  ) {
    return 'photo';
  }
  return 'unsupported';
}

export function isAcceptedUploadFile(file: Pick<FileLike, 'name' | 'type'>): boolean {
  return classifyUploadFile(file) !== 'unsupported';
}

export function isResizablePhotoFile(file: Pick<FileLike, 'name' | 'type'>): boolean {
  return classifyUploadFile(file) === 'photo';
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function describeSectionCounts(files: ReadonlyArray<Pick<FileLike, 'name' | 'type'>>): string {
  let pdfCount = 0;
  let photoCount = 0;
  let otherCount = 0;

  for (const file of files) {
    const kind = classifyUploadFile(file);
    if (kind === 'pdf') {
      pdfCount += 1;
    } else if (kind === 'photo' || kind === 'heic') {
      photoCount += 1;
    } else {
      otherCount += 1;
    }
  }

  const parts: string[] = [];
  if (pdfCount > 0) {
    parts.push(`${pdfCount} ${pdfCount === 1 ? 'PDF' : 'PDFs'}`);
  }
  if (photoCount > 0) {
    parts.push(`${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}`);
  }
  if (otherCount > 0 && parts.length === 0) {
    parts.push(`${otherCount} ${otherCount === 1 ? 'file' : 'files'}`);
  }

  return parts.join(' and ');
}

export function buildPageNotes(groups: {
  worksheet: ReadonlyArray<Pick<FileLike, 'name' | 'type'>>;
  working: ReadonlyArray<Pick<FileLike, 'name' | 'type'>>;
  answers: ReadonlyArray<Pick<FileLike, 'name' | 'type'>>;
}): string {
  const sentences: string[] = [];

  const worksheetDesc = describeSectionCounts(groups.worksheet);
  if (worksheetDesc) {
    sentences.push(`Worksheet: ${worksheetDesc}.`);
  }

  const workingDesc = describeSectionCounts(groups.working);
  if (workingDesc) {
    sentences.push(`Working: ${workingDesc}.`);
  }

  const answersDesc = describeSectionCounts(groups.answers);
  if (answersDesc) {
    sentences.push(`Answer key: ${answersDesc}.`);
  }

  return sentences.join(' ');
}

export interface UploadLimitValidationResult {
  valid: boolean;
  error: string | null;
  totalFiles: number;
  totalBytes: number;
}

export function validateUploadLimits(
  allFiles: ReadonlyArray<FileLike>
): UploadLimitValidationResult {
  const totalFiles = allFiles.length;
  const totalBytes = allFiles.reduce((sum, f) => sum + Math.max(0, f.size), 0);

  if (totalFiles > MAX_TOTAL_FILES) {
    return {
      valid: false,
      error: `Too many files (${totalFiles} selected). The maximum is ${MAX_TOTAL_FILES} files in total — please remove some photos or combine pages into a PDF.`,
      totalFiles,
      totalBytes,
    };
  }

  const oversized = allFiles.find((f) => f.size > MAX_FILE_BYTES);
  if (oversized) {
    return {
      valid: false,
      error: `"${oversized.name}" is ${formatBytesCompact(oversized.size)}, which exceeds the 14 MB per-file limit. Please use smaller photos or compress the PDF before uploading.`,
      totalFiles,
      totalBytes,
    };
  }

  if (totalBytes > MAX_TOTAL_BYTES) {
    return {
      valid: false,
      error: `All files together total ${formatBytesCompact(totalBytes)}, which exceeds the 14 MB combined upload limit. Please try fewer or smaller photos.`,
      totalFiles,
      totalBytes,
    };
  }

  return {
    valid: true,
    error: null,
    totalFiles,
    totalBytes,
  };
}

function replaceExtensionWithJpg(fileName: string): string {
  const trimmed = fileName.trim() || 'photo.jpg';
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0) {
    return `${trimmed}.jpg`;
  }
  return `${trimmed.slice(0, lastDot)}.jpg`;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxLongSide = MAX_IMAGE_LONG_SIDE
): { width: number; height: number; wasScaled: boolean } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const longSide = Math.max(safeW, safeH);

  if (longSide <= maxLongSide) {
    return { width: safeW, height: safeH, wasScaled: false };
  }

  const scale = maxLongSide / longSide;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
    wasScaled: true,
  };
}

async function decodeImageForCanvas(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement decoding
    }
  }

  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to read image "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

export async function shrinkPhotoFileIfNeeded(file: File): Promise<File> {
  if (!isResizablePhotoFile(file)) {
    return file;
  }
  if (typeof document === 'undefined') {
    return file;
  }

  try {
    const decoded = await decodeImageForCanvas(file);
    try {
      const target = computeScaledDimensions(decoded.width, decoded.height, MAX_IMAGE_LONG_SIDE);
      const canvas = document.createElement('canvas');
      canvas.width = target.width;
      canvas.height = target.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return file;
      }

      // Fill white background before drawing transparent PNG/WEBP so JPEG has crisp paper contrast
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, target.width, target.height);
      ctx.drawImage(decoded.source, 0, 0, target.width, target.height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
      );
      if (!blob) {
        return file;
      }

      const isAlreadyJpeg =
        file.type.toLowerCase() === 'image/jpeg' ||
        file.name.toLowerCase().endsWith('.jpg') ||
        file.name.toLowerCase().endsWith('.jpeg');

      if (!target.wasScaled && isAlreadyJpeg && blob.size >= file.size) {
        return file;
      }

      return new File([blob], replaceExtensionWithJpg(file.name), {
        type: 'image/jpeg',
        lastModified: file.lastModified || Date.now(),
      });
    } finally {
      decoded.cleanup();
    }
  } catch {
    // If browser cannot decode the image, pass the original file through without blocking
    return file;
  }
}

export async function prepareUploadFiles(files: File[]): Promise<File[]> {
  const prepared: File[] = [];
  for (const file of files) {
    prepared.push(await shrinkPhotoFileIfNeeded(file));
  }
  return prepared;
}
