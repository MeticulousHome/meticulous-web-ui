import type { Plugin } from "vite";

export interface PrivateEditorResolution {
  available: boolean;
  sourceDir: string | null;
  alias: Record<string, string>;
  fsAllow: string[];
}

export declare function resolvePrivateEditorPaths(
  env: Record<string, string>,
): PrivateEditorResolution;

export declare function meticulousProfileEditorPlugin(
  editor: PrivateEditorResolution,
): Plugin;
