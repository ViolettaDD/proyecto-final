/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** Solo desarrollo [PROVISIONAL PR-05]: 'estudiante' | 'administrador'. Ignorada en build. */
  readonly VITE_SESION_SIMULADA?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
