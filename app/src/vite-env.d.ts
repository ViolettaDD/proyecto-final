/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** Solo desarrollo [PROVISIONAL PR-05]: 'student' | 'admin'. Ignorada en build. */
  readonly VITE_SESION_SIMULADA?: string
  /** Dominios de correo institucional separados por coma [PROVISIONAL P-30]. Ej.: "usfq.edu.ec,estud.usfq.edu.ec". */
  readonly VITE_DOMINIOS_INSTITUCIONALES?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
