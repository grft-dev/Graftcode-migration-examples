/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Graftcode Gateway WebSocket endpoint, e.g. ws://localhost:9180/ws */
  readonly VITE_GRAFT_HOST?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
