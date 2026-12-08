/** R2 object key: media/{userId}/{tutorialId}/{stepId}.webp */
export function stepImageR2Key(
  userId: string,
  tutorialId: string,
  stepId: string,
): string {
  return `media/${userId}/${tutorialId}/${stepId}.webp`;
}

const WEBP_DATA_URL_RE = /^data:image\/webp;base64,(.+)$/i;

export function parseWebpDataUrl(dataUrl: string): Uint8Array | null {
  const match = WEBP_DATA_URL_RE.exec(dataUrl.trim());
  if (!match) return null;
  try {
    const binary = atob(match[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export function webpBufferToDataUrl(buffer: ArrayBuffer): string {
  const u8 = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    binary += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  return `data:image/webp;base64,${btoa(binary)}`;
}