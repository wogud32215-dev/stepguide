"use client";

import { useEffect } from "react";

import { useTutorialStore } from "@/store/useTutorialStore";

export function StoreHydrator() {
  const init = useTutorialStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  return null;
}
