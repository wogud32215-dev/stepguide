import type { Metadata } from "next";
import { Suspense } from "react";

import { RecordWorkspace } from "@/components/record/record-workspace";

export const metadata: Metadata = {
  title: "스텝 캡처 · StepGuide",
};

export default function RecordPage() {
  return (
    <Suspense>
      <RecordWorkspace />
    </Suspense>
  );
}
