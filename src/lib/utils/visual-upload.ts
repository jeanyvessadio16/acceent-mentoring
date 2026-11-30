export const MAX_VISUAL_IMAGE_BYTES = 5 * 1024 * 1024; // 5 Mo

export type AllowedVisualMimeType = "image/jpeg" | "image/png" | "image/webp";

export type VisualValidationResult =
  | {
      valid: true;
      mimeType: AllowedVisualMimeType;
      ext: "jpg" | "png" | "webp";
    }
  | {
      valid: false;
      error: string;
    };

export function validateVisualImageBytes(
  size: number,
  bytes: Uint8Array
): VisualValidationResult {
  if (!Number.isFinite(size) || size <= 0 || bytes.length === 0) {
    return { valid: false, error: "Le fichier image sélectionné est vide." };
  }

  if (size > MAX_VISUAL_IMAGE_BYTES || bytes.length > MAX_VISUAL_IMAGE_BYTES) {
    return {
      valid: false,
      error: "Le visuel ne doit pas dépasser 5 Mo.",
    };
  }

  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { valid: true, mimeType: "image/jpeg", ext: "jpg" };
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { valid: true, mimeType: "image/png", ext: "png" };
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { valid: true, mimeType: "image/webp", ext: "webp" };
  }

  return {
    valid: false,
    error: "Format non supporté. Choisissez une image JPG, PNG ou WEBP.",
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function readVisualFileAsDataUrl(file: File): Promise<
  | { ok: true; dataUrl: string }
  | { ok: false; error: string }
> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const check = validateVisualImageBytes(file.size, bytes);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const base64 = uint8ToBase64(bytes);
  return {
    ok: true,
    dataUrl: `data:${check.mimeType};base64,${base64}`,
  };
}
