/// <reference types="vite/client" />

declare module "virtual:meticulous-profile-editor" {
  export const PROFILE_EDITOR_AVAILABLE: boolean;
}

declare module "virtual:meticulous-profile-editor-overlay" {
  import type { ComponentType } from "react";
  import type {
    ProfileEditorRequest,
    ProfileEditorSlotProps,
  } from "./components/profiles/editorSupport";

  const ProfileEditorOverlay: ComponentType<
    Omit<ProfileEditorSlotProps, "request"> & { request: ProfileEditorRequest }
  >;
  export default ProfileEditorOverlay;
}
