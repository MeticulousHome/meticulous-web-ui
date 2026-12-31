import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const VIRTUAL_EDITOR_ID = "virtual:meticulous-profile-editor";
const RESOLVED_VIRTUAL_EDITOR_ID = `\0${VIRTUAL_EDITOR_ID}`;
const VIRTUAL_OVERLAY_ID = "virtual:meticulous-profile-editor-overlay";
const RESOLVED_VIRTUAL_OVERLAY_ID = `\0${VIRTUAL_OVERLAY_ID}`;

/**
 * Resolves the optional private `@meticulous-home/profile-editor-react` package
 * during machine-image builds while keeping public GPL-3.0 builds 100%
 * credential-free.
 *
 * Activated when either:
 *  - `PROFILE_EDITOR_DIR` points to a checkout of `meticulous-profile-editor`, OR
 *  - `@meticulous-home/profile-editor-react` is installed in `node_modules`.
 */
export function resolvePrivateEditorPaths(env) {
  const explicitDir = env.PROFILE_EDITOR_DIR || process.env.PROFILE_EDITOR_DIR;
  if (explicitDir) {
    const root = path.resolve(explicitDir);
    const coreEntry = path.join(root, "packages/core/src/index.ts");
    const reactEntry = path.join(root, "packages/react/src/index.ts");
    const reactSrcDir = path.join(root, "packages/react/src");
    const stylesEntry = path.join(root, "packages/react/styles.css");
    if (fs.existsSync(coreEntry) && fs.existsSync(reactEntry)) {
      return {
        available: true,
        sourceDir: reactSrcDir,
        alias: {
          "@meticulous-home/profile-editor-core": coreEntry,
          "@meticulous-home/profile-editor-react/styles.css": stylesEntry,
          "@meticulous-home/profile-editor-react": reactEntry,
          react: path.resolve("node_modules/react"),
          "react-dom": path.resolve("node_modules/react-dom"),
          "lucide-react": path.resolve("node_modules/lucide-react"),
          "@dnd-kit/core": path.resolve("node_modules/@dnd-kit/core"),
          "@dnd-kit/sortable": path.resolve("node_modules/@dnd-kit/sortable"),
          "@dnd-kit/utilities": path.resolve("node_modules/@dnd-kit/utilities"),
        },
        fsAllow: [path.resolve("."), root],
      };
    }
  }

  const installedReactPkg = path.resolve(
    "node_modules/@meticulous-home/profile-editor-react/package.json",
  );
  if (fs.existsSync(installedReactPkg)) {
    const pkgDir = path.dirname(installedReactPkg);
    const distDir = path.join(pkgDir, "dist");
    return {
      available: true,
      sourceDir: fs.existsSync(distDir) ? distDir : pkgDir,
      alias: {},
      fsAllow: [],
    };
  }

  return {
    available: false,
    sourceDir: null,
    alias: {},
    fsAllow: [],
  };
}

export function meticulousProfileEditorPlugin(editor) {
  return {
    name: "meticulous-profile-editor-slot",
    enforce: "pre",
    resolveId(id) {
      if (id === VIRTUAL_EDITOR_ID) return RESOLVED_VIRTUAL_EDITOR_ID;
      if (id === VIRTUAL_OVERLAY_ID) return RESOLVED_VIRTUAL_OVERLAY_ID;
      return null;
    },
    transform(code, id) {
      if (!editor.available || !editor.sourceDir) return null;
      if (
        !id.endsWith("src/index.css") ||
        !code.includes('@import "tailwindcss";')
      ) {
        return null;
      }
      // Tell Tailwind v4 to scan the private editor package for utility classes
      // only when the editor is actually bundled into this build.
      const normalized = editor.sourceDir.replace(/\\/g, "/");
      return code.replace(
        '@import "tailwindcss";',
        `@import "tailwindcss";\n@source ${JSON.stringify(normalized)};`,
      );
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_EDITOR_ID) {
        return `export const PROFILE_EDITOR_AVAILABLE = ${editor.available ? "true" : "false"};`;
      }
      if (id !== RESOLVED_VIRTUAL_OVERLAY_ID) return null;
      if (!editor.available) {
        return "export default function ProfileEditorOverlay() { return null; }";
      }
      return `
import React from "react";
import "@meticulous-home/profile-editor-react/styles.css";
import {
  DEFAULT_OFFLINE_EQUIPMENT_CATALOG,
} from "@meticulous-home/profile-editor-core";
import {
  SharedEspressoEditor,
  SharedPourOverEditor,
} from "@meticulous-home/profile-editor-react";

export default function ProfileEditorOverlay({
  request,
  leverCapability,
  onClose,
  onSaveEspresso,
  onSavePourOver,
  onToast,
}) {
  if (request.method === "pour_over") {
    return React.createElement(SharedPourOverEditor, {
      initialDocument: request.profile,
      isNewProfile: Boolean(request.isNew),
      host: {
        environment: "machine-web",
        method: "pour_over",
        showValveLane: false,
        allowCustomEquipment: false,
        equipmentCatalog: DEFAULT_OFFLINE_EQUIPMENT_CATALOG,
        onClose,
        onToast,
        savePourOver: async ({ document }) => {
          const res = await onSavePourOver(document);
          return res.ok ? { ok: true, document } : { ok: false, error: res.error };
        },
      },
    });
  }

  return React.createElement(SharedEspressoEditor, {
    initialProfile: request.profile,
    isNewProfile: Boolean(request.isNew),
    host: {
      environment: "machine-web",
      method: "espresso",
      leverCapability,
      onClose,
      onToast,
      saveEspresso: async ({ profile, andLoad }) => {
        const res = await onSaveEspresso(profile, Boolean(andLoad));
        return res.ok ? { ok: true, profile } : { ok: false, error: res.error };
      },
    },
  });
}
`;
    },
  };
}
