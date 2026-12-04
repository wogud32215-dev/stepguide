export type EditorTool = "select" | "hotspot" | "blur";

export type EditorSelection =
  | { kind: "hotspot" }
  | { kind: "blur"; id: string }
  | null;