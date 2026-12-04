"use client";

import {
  BlendIcon,
  MousePointer2Icon,
  SquareDashedIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { EditorTool } from "./types";

interface EditorToolbarProps {
  tool: EditorTool;
  onToolChange: (tool: EditorTool) => void;
}

const TOOLS: {
  id: EditorTool;
  label: string;
  icon: typeof MousePointer2Icon;
}[] = [
  { id: "hotspot", label: "클릭 박스 (Hotspot) 그리기", icon: SquareDashedIcon },
  { id: "blur", label: "블러 (Blur) 영역 그리기", icon: BlendIcon },
  { id: "select", label: "선택·이동", icon: MousePointer2Icon },
];

export function EditorToolbar({ tool, onToolChange }: EditorToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
      {TOOLS.map(({ id, label, icon: Icon }) => (
        <Button
          key={id}
          type="button"
          size="sm"
          variant={tool === id ? "default" : "outline"}
          className={cn(tool === id && "ring-1 ring-ring")}
          onClick={() => onToolChange(id)}
        >
          <Icon />
          {label}
        </Button>
      ))}
    </div>
  );
}