## Qué cambia
<!-- Una o dos frases. -->

- **Carril:** A (acceso) / B (catálogo) / C (reservas) / compartido
- **Spec:** `docs/specs/0N-.../spec.md` (tarea T_ de `tasks.md`)
- **Reglas que cumple:** RN-__, RN-__
- **[PROVISIONAL]:** P-__ (qué asumimos) — o "ninguno"

## Base de datos
- [ ] No toca la base
- [ ] Trae migración nueva (`YYYYMMDDHHMMSS_<carril>_<desc>.sql`) con RLS → **@dueña del proyecto: aplicar y correr `npm run db:types`**
- [ ] Solo toca el esquema de mi carril (si pide algo de otro carril, está enlazado aquí)

## Verificación (skill `phase-gate`)
- [ ] `npm run typecheck` · `npm run lint` · `npm run test` · `npm run build` en verde (CI)
- [ ] Criterios Dado/Cuando/Entonces de la tarea, incluidos errores y vacíos
- [ ] Solo tokens de `tokens.css`; estados con su nombre exacto; horas en 24 h
- [ ] Textos en `es` y `en`; revisado en EN sin nada en español
- [ ] Revisado a 360 px, con teclado (foco visible) y 48 px táctiles
- [ ] Sin secretos ni service_role en el diff
- [ ] Subagente `revisor` sin fallos abiertos

## Capturas (360 px)
<!-- Opcional pero muy útil. -->
