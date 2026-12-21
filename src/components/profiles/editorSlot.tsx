import { lazy, Suspense, useEffect } from "react";
import { PROFILE_EDITOR_AVAILABLE } from "virtual:meticulous-profile-editor";
import { Spinner } from "../ui/Spinner";
import type { ProfileEditorSlotProps } from "./editorSupport";

const ProfileEditorOverlay = lazy(
  () => import("virtual:meticulous-profile-editor-overlay"),
);

/**
 * Credential-free host slot for the shared Brew Profile Editor.
 * Public builds render nothing (all view/import/download controls continue
 * working); private machine-image builds inject `@meticulous-home/profile-editor-react`
 * through a lazy-loaded Vite virtual module so initial page load stays lean.
 */
export function ProfileEditorSlot(props: ProfileEditorSlotProps) {
  const { request } = props;

  useEffect(() => {
    if (!request || !PROFILE_EDITOR_AVAILABLE) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverflowX = document.body.style.overflowX;
    const prevHtmlOverflowX = document.documentElement.style.overflowX;
    document.body.style.overflow = "hidden";
    document.body.style.overflowX = "hidden";
    document.documentElement.style.overflowX = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overflowX = prevBodyOverflowX;
      document.documentElement.style.overflowX = prevHtmlOverflowX;
    };
  }, [request]);

  if (!request || !PROFILE_EDITOR_AVAILABLE) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        request.method === "pour_over"
          ? "Pour-Over Profile Editor"
          : "Espresso Profile Editor"
      }
      className="fixed inset-0 z-50 overflow-y-auto bg-[var(--canvas)]"
    >
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#0c0c0c] text-[#b0b0b0]">
            <Spinner />
          </div>
        }
      >
        <ProfileEditorOverlay {...props} request={request} />
      </Suspense>
    </div>
  );
}
