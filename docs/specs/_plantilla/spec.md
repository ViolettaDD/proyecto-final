# Spec 0N — <nombre>

> Copia esta carpeta a `docs/specs/0N-<carril>/` (o a una subcarpeta por tarea grande). Borra las notas entre `<>`.
> Estado: Borrador | En revisión | **Aprobada por <nombre>, <fecha>**. Sin "Aprobada" no se escribe código (AGENTS.md, Flujo).

- **Carril / dueña:** <A, B o C> / <nombre>
- **Rama:** `feat/<carril>-<tarea>`
- **Historias del backlog:** <IDs H-Ex-yy de [docs/backlog/](../../backlog/README.md) que cubre esta spec; en cada historia se enlaza esta spec>

## 1. Objetivo
<Una o dos frases: qué problema del PRD resuelve y para quién.>

## 2. Historias de usuario
- Como <estudiante | administrador>, quiero <acción> para <beneficio>. (alcance n.º <x> del PRD)

## 3. Reglas que cumple
| Regla | Cómo se cumple aquí |
|---|---|
| RN-xx | <…> |
| D-xx | <…> |

## 4. Criterios de aceptación
Incluye siempre el camino feliz, los **errores** y los **vacíos**.
- **CA-1 (feliz).** Dado <contexto>, cuando <acción>, entonces <resultado observable>.
- **CA-2 (error).** Dado <…>, cuando <falla la red / dato inválido / sin permiso>, entonces <mensaje de DESIGN.md §9, sin códigos técnicos> y <cómo reintenta>.
- **CA-3 (vacío).** Dado <no hay datos>, cuando <…>, entonces <estado Vacío con ícono, frase y botón (DESIGN.md §7)>.
- **CA-4 (idioma).** Dado el idioma EN, cuando <…>, entonces ningún texto queda en español.

## 5. Datos: tablas, funciones y RLS
- **Tablas nuevas o cambiadas** (solo de este carril): <tabla: columnas, tipos, llaves>.
- **Funciones / vistas expuestas** (contrato para otros carriles; actualizar docs/arquitectura.md): <nombre(args) → retorno>.
- **Lo que lee de otros carriles** (por su contrato): <…>.
- **RLS** por tabla:
  | Tabla | select | insert | update | delete |
  |---|---|---|---|---|
  | <t> | estudiante: propias; admin: todas | … | … | … |
- **Migraciones:** `YYYYMMDDHHMMSS_<carril>_<desc>.sql`. **Semilla:** `supabase/seeds/0N_<carril>.sql`.

## 6. Pantallas (DESIGN.md)
| Pantalla | Sección de DESIGN.md | Ruta | Rol |
|---|---|---|---|
| <…> | §7 <…> | `/…` | estudiante / administrador |
Estados: cargando, vacío, error y éxito de cada pantalla. Textos nuevos en `locales/{es,en}/<carril>.json`.

## 7. [PROVISIONAL]
| P-xx | Qué asumimos ("mientras tanto") | Dónde se marca en el código |
|---|---|---|
| P-xx | <…> | `<archivo>` comentario `[PROVISIONAL P-xx]` |

## 8. Fuera de alcance
- <Lo que explícitamente NO hace esta spec y quién lo hace.>

## 9. Preguntas antes de aprobar
- <Lo que no está en el PRD ni en DESIGN.md: se pregunta, no se improvisa.>
