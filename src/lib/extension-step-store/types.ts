import type { Hotspot } from "@/types/tutorial";

export type ExtensionStepPayload = {
  id: string;
  t: number;
  clickKey?: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  hotspot: Hotspot | null;
  afterNavigation?: boolean;
};

export type ExtensionRelayKv = {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number },
  ): Promise<void>;
};

export interface ExtensionStepStore {
  appendExtensionStep(
    sessionId: string,
    step: Omit<ExtensionStepPayload, "id">,
  ): Promise<{ entry: ExtensionStepPayload; deduped: boolean }>;

  listExtensionSteps(
    sessionId: string,
    after: number,
  ): Promise<ExtensionStepPayload[]>;
}