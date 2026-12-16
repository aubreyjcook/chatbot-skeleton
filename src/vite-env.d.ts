/// <reference types="vite/client" />

interface ViteTypeOptions {
  // Disallow import.meta.env keys that are not declared on ImportMetaEnv.
  strictImportMetaEnv: unknown
}

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
  readonly VITE_CHAT_ENDPOINT?: string
  readonly VITE_CHAT_MODEL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
