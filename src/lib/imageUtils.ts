export const MAX_IMAGE_WIDTH = 1440;
export const WEBP_QUALITY = 0.75;

export const SAMPLE_WIDTH = 64;
export const SAMPLE_HEIGHT = 36;

export interface CompressedImage {
  dataUrl: string;
  width: number;
  height: number;
}

export type FrameSample = Uint8Array;

/** 이미지 소스를 최대 1440px 너비로 줄여 WebP data URL로 만든다. */
export function compressImageSource(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
): CompressedImage {
  if (!sourceWidth || !sourceHeight) {
    throw new Error("이미지 크기를 알 수 없습니다.");
  }

  const scale = Math.min(1, MAX_IMAGE_WIDTH / sourceWidth);
  const width = Math.round(sourceWidth * scale);
  const height = Math.round(sourceHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D 컨텍스트를 만들 수 없습니다.");

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);

  return {
    dataUrl: canvas.toDataURL("image/webp", WEBP_QUALITY),
    width,
    height,
  };
}

export async function compressDataUrl(dataUrl: string): Promise<CompressedImage> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return compressImageFile(blob);
}

export async function compressImageFile(file: Blob): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(file);
  try {
    return compressImageSource(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

/** 현재 프레임을 64×36 그레이스케일 샘플로 만든다. */
export function sampleFrame(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  canvas: HTMLCanvasElement,
): FrameSample | null {
  if (!sourceWidth || !sourceHeight) return null;

  if (canvas.width !== SAMPLE_WIDTH) canvas.width = SAMPLE_WIDTH;
  if (canvas.height !== SAMPLE_HEIGHT) canvas.height = SAMPLE_HEIGHT;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);

  const { data } = ctx.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
  const gray = new Uint8Array(SAMPLE_WIDTH * SAMPLE_HEIGHT);
  for (let i = 0, p = 0; p < gray.length; i += 4, p++) {
    gray[p] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
  }
  return gray;
}

/**
 * 두 샘플의 픽셀 평균 절대 차이 (0–1).
 * 1은 완전히 다른 프레임, 0은 동일 프레임.
 */
export function frameDiff(a: FrameSample, b: FrameSample): number {
  if (a.length !== b.length || a.length === 0) return 1;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += Math.abs(a[i] - b[i]);
  }
  return sum / (a.length * 255);
}