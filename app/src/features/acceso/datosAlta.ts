// Datos opcionales del alta (RN-40, D-42) [PROVISIONAL P-45]. Mismas reglas que validarAlta en la Edge
// Function crear-estudiante y que los check de profiles (*_acceso_profile_extra_fields.sql).

export interface OpcionalesAlta {
  semester: number | null
  phone: string | null
  career: string | null
}

export type ErrorOpcional = 'invalid_semester' | 'invalid_phone' | 'invalid_career'

export type ResultadoOpcionales =
  | { ok: true; datos: OpcionalesAlta }
  | { ok: false; errores: Partial<Record<keyof OpcionalesAlta, ErrorOpcional>> }

export function validarOpcionales(semestre: string, telefono: string, carrera: string): ResultadoOpcionales {
  const s = semestre.trim()
  const tel = telefono.trim().replace(/\s+/g, ' ')
  const c = carrera.trim()
  const digitos = tel.replace(/[^0-9]/g, '').length
  const errores: Partial<Record<keyof OpcionalesAlta, ErrorOpcional>> = {}
  if (s !== '' && !/^([1-9]|1[0-2])$/.test(s)) errores.semester = 'invalid_semester'
  if (tel !== '' && (!/^\+?[0-9 ]+$/.test(tel) || digitos < 7 || digitos > 15)) errores.phone = 'invalid_phone'
  if (c.length > 80) errores.career = 'invalid_career'
  if (Object.keys(errores).length > 0) return { ok: false, errores }
  return {
    ok: true,
    datos: { semester: s === '' ? null : Number(s), phone: tel === '' ? null : tel, career: c === '' ? null : c },
  }
}
