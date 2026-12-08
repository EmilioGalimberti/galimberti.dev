# Workflow de features

## Archivo de estado

`features_list.json` es el backlog ejecutable. El usuario elige una feature; el agente no se autoasigna trabajo.

## Selección

Ejemplos:

```text
Trabajemos F001.
Quiero hacer ahora F017.
Retomemos la feature activa.
```

Al seleccionar una feature:

1. Validar JSON y dependencias.
2. Comprobar que no haya otra feature activa.
3. Crear/seleccionar la rama según `GIT_WORKFLOW.md`.
4. Establecer `currentFeatureId` y `status: "in_progress"`.
5. Actualizar `updatedAt`.
6. Ejecutar `node scripts/validate-features.mjs`.

Si el usuario pide cambiar de feature mientras otra está activa, no descartar el trabajo. Preguntar si pausa la actual o si continúa en otra rama, y reflejar explícitamente la decisión.

## Transiciones permitidas

```text
pending → in_progress → review → done
                   ↘ blocked ↗
```

También se puede volver a `pending` si el usuario pausa o retira la selección.

### `in_progress`

La implementación está en curso. Solo una feature puede tener este estado.

### `blocked`

Agregar un campo `blocker` con causa concreta y qué se necesita. Mantener la feature como actual salvo indicación distinta. No marcar bloqueos por comodidad: primero investigar e intentar resolver dentro del alcance y permisos.

### `review`

El agente terminó la implementación y toda la verificación posible. Debe informar evidencia y limitaciones. La feature sigue seleccionada y **no está aceptada**.

### `done`

Solo se establece después de una instrucción inequívoca del usuario que identifique la feature.

Al aprobar:

```json
"status": "done",
"approval": {
  "by": "user",
  "date": "YYYY-MM-DD",
  "confirmation": "Frase o resumen fiel de la confirmación"
}
```

Además, `currentFeatureId` vuelve a `null` si apuntaba a esa feature.

No son aprobación suficiente:

- “Perfecto”, “gracias” o un emoji sin referencia a completar.
- CI verde.
- PR creado o mergeado.
- Deploy exitoso.
- Que todos los tests pasen.
- Que el agente considere cumplidos los criterios.

Ante una respuesta ambigua, mantener `review` y preguntar solo si hace falta.

## Reapertura

Si el usuario pide cambios después de `done`, no sobrescribir el historial de aprobación silenciosamente. Registrar la reapertura como nueva feature de fix/mejora o, si el usuario pide explícitamente reabrir, volver a `in_progress` y limpiar `approval` documentando el motivo.

## Dependencias

- `dependsOn` contiene IDs que deben estar `done` antes de comenzar.
- No comenzar una feature con dependencias pendientes sin autorización explícita.
- No marcar dependencias como hechas para desbloquear trabajo.
- No implementar una dependencia como “parte” de otra feature si tiene su propio ID.

## Relación con Git

El estado editorial de una feature y el estado del PR son independientes:

- PR abierto + feature en `review` es válido.
- PR mergeado + feature en `review` también es válido hasta aceptación.
- El agente nunca mergea su PR.
- `done` no autoriza deploy, tag o release.

## Validación

Ejecutar después de cada edición:

```bash
node scripts/validate-features.mjs
```

El validador comprueba estructura, IDs únicos, dependencias, estados, una sola feature activa, aprobación y consistencia de `currentFeatureId`.

Para listar el backlog:

```bash
node -e "const f=require('./features_list.json'); console.table(f.features.map(({id,title,status})=>({id,title,status})))"
```
