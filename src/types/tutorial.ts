/** 이미지 기준 백분율. 각 값 0–100 */
export type RectPercent = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Hotspot = RectPercent;

export type BlurRegion = RectPercent & { id: string };

export interface Step {
  id: string;
  /** 0..n-1, 항상 steps 배열 인덱스와 일치 */
  order: number;
  /** data:image/webp;base64,... (Canvas 압축 후) */
  imageDataUrl: string;
  /** 압축된 이미지의 px 크기. aspect-ratio 계산 전용이며 오버레이 좌표에는 쓰지 않는다. */
  imageWidth: number;
  imageHeight: number;
  instruction: string;
  hotspot: Hotspot | null;
  blurs: BlurRegion[];
}

export interface Tutorial {
  id: string;
  title: string;
  /** epoch ms */
  createdAt: number;
  /** epoch ms */
  updatedAt: number;
  steps: Step[];
}

/** 홈 목록용 경량 메타. 전체 스텝 이미지를 읽지 않고 목록을 그리기 위함. */
export interface TutorialSummary {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  stepCount: number;
  coverImageDataUrl: string | null;
}

export type NewStepInput = Pick<
  Step,
  "imageDataUrl" | "imageWidth" | "imageHeight"
> &
  Partial<Pick<Step, "instruction" | "hotspot" | "blurs">>;

export type StepPatch = Partial<Omit<Step, "id" | "order">>;
