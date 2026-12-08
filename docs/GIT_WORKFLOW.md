# Git Workflow — Portafolio Web

> Documento de convenciones para que un agente (o cualquier desarrollador) maneje este repositorio de forma correcta y consistente.
> Contexto: portafolio personal, una sola persona, despliegue automático desde `main`.
> **Regla de oro:** el agente desarrolla y **entrega un PR abierto** — el merge a `main` lo ejecuta **únicamente el dueño del repo**, tras revisar. Ningún agente aprueba ni fusiona su propio PR.

---

## 0. División de roles

| Quién | Hace | **Nunca** hace |
|---|---|---|
| **Agente** | Crear ramas, commits, push, abrir PR, responder comentarios de revisión | Hacer merge a `main`, aprobar/cerrar su propio PR, pushear directo a `main` |
| **Dueño (humano)** | Revisar diffs, pedir cambios, **apretar el botón de merge**, crear tags/releases | — |

Flujo: el agente entrega un PR → el dueño revisa → **merge manual** → deploy automático desde `main`.

---

## 1. Modelo de ramas: Trunk-Based Development

**`main` es la única rama permanente.** Siempre debe quedar deployable. Nada de ramas `develop` de larga vida (GitFlow está prohibido para este proyecto: puro sobrecosto sin equipo).

```
main ──●──●──●──●──●──●───  ← siempre deployable, se auto-despliega
      ╲    ╱  ╲   ╱
       ●──●   ●─╱          ← ramas cortas (1–3 días), se borran tras mergear
```

### Reglas de ramas

| Regla    | Detalle                                                                                             |
| -------- | --------------------------------------------------------------------------------------------------- |
| Origen   | Toda rama nace de `main` actualizado (`git checkout -b <rama> main`)                                |
| Vida     | Máximo 1–3 días. Si una rama vive más, dividir el trabajo en incrementos más pequeños               |
| Nombre   | `feature/<desc>`, `fix/<desc>`, `chore/<desc>`, `refactor/<desc>` — kebab-case, corto y descriptivo |
| Cierre   | Tras el merge (**que hace el dueño**), eliminar la rama. Activar en GitHub "Automatically delete head branches" para que sea automático |
| Ejemplos | `feature/redesign-hero`, `fix/mobile-nav-overlap`, `chore/update-deps`                              |

### Flujo de trabajo estándar

```bash
git checkout main && git pull            # actualizar main
git checkout -b feature/add-blog         # crear rama
# ... trabajo incremental (ver sección 2) ...
git push -u origin feature/add-blog      # subir la rama
# abrir PR en GitHub (botón "Compare & pull request") ← el trabajo del AGENTE termina aquí
# ... el DUEÑO revisa y hace squash merge manualmente ...
git checkout main && git pull            # sincronizarse tras el merge
```

- **Siempre usar Pull Requests**: deja historial del "por qué", habilita CI automático y fuerza una revisión humana del diff.
- **El agente NO mergea.** Su entregable final es el PR abierto, con CI en verde y descripción completa. El botón de merge lo aprieta solo el dueño del repo tras revisar.
- Merge: **squash merge** (lo ejecuta el dueño) para mantener `main` lineal y limpio.
- Si el dueño deja comentarios de revisión, el agente corrige **en la misma rama**, hace push, responde los comentarios, y vuelve a esperar.

---

## 2. Commits: convenciones

### Mensajes: Conventional Commits

```
<tipo>: <descripción corta en imperativo, max ~72 chars>

<opcional: cuerpo explicando el POR QUÉ, no el qué>
```

Tipos válidos:

| Tipo | Cuándo |
|---|---|
| `feat` | Nueva funcionalidad (sección nueva, proyecto agregado, animación) |
| `fix` | Corrección de bug |
| `refactor` | Cambio de código que no arregla nada ni agrega feature |
| `docs` | Solo documentación |
| `test` | Tests |
| `chore` | Dependencias, config, tooling, CI |
| `style` | Formato, espaciado (sin cambio de lógica) |

✅ Buenos:
```
feat: add project detail modal with image gallery
fix: correct mobile nav z-index overlapping hero section
chore: update vite and regenerate lockfile
```

❌ Malos: `update stuff`, `fix`, `wip`, `final portfolio v2 lol`, `commit`.

### Commits atómicos y frecuentes

- **Un commit = una cosa lógica.** Nunca mezclar feature + refactor + formato + deps en un mismo commit.
- Target ~100 líneas por commit; ~300 aceptable para un cambio lógico único; >1000 → dividir.
- Patrón: implementar slice → probar → verificar → **commitear** → siguiente slice.
- Cada commit es un save point: si lo siguiente rompe, `git revert`/`reset` devuelve al último estado bueno.
- Refactor y feature van en commits separados (idealmente hasta en PRs separados).
- Cambios de formato (prettier, etc.) **nunca** mezclados con cambios de comportamiento.

### Higiene pre-commit (obligatoria antes de cada commit)

```bash
git diff --staged                 # revisar exactamente qué se va a commitear
git diff --staged --name-only -G'secret|token|password|api_key'   # 0 archivos o revisar
npm run lint && npm run build     # (o el equivalente del stack)
```

- Si hay pre-commit hooks (husky + lint-staged), dejarlos pasar — no usar `--no-verify` salvo emergencia documentada.

---

## 3. Estructura del repositorio

### `.gitignore` (desde el primer commit)

Debe cubrir como mínimo:

```gitignore
node_modules/
dist/
build/
.env
.env.local
*.pem
.DS_Store
Thumbs.db
.turbo/
.next/
coverage/
```

**Nunca commitear:** `node_modules/`, artefactos de build (`dist/`, `.next/`), `.env*` con secretos, config de IDE personal (`.vscode/` salvo que sea compartida intencionalmente).

Sí se commitea: `package-lock.json` (o el lockfile del gestor usado), migraciones si existen.

### Estructura esperada

```
portafolio/
├── .github/workflows/    # CI/CD (ver sección 5)
├── docs/                 # este tipo de documentación
├── src/                  # código fuente
├── public/               # assets estáticos
├── .gitignore
├── README.md             # qué es, stack, cómo correrlo, screenshots
└── package.json
```

---

## 4. Versionado y releases

- **Semantic Versioning** para los tags: `vMAJOR.MINOR.PATCH`
  - `MAJOR` — rediseño mayor / breaking del sitio
  - `MINOR` — sección o feature nueva, retrocompatible
  - `PATCH` — fix de bug o ajuste de contenido
- Un release **es un tag inmutable**, no "lo último de main":

```bash
git tag -a v1.0.0 -m "Release 1.0.0 — sitio completo"
git push origin v1.0.0
```

- **CHANGELOG.md**: entradas curadas para humanos, agrupadas por impacto:

```markdown
## [1.1.0] - 2026-12-06
### Added
- Sección de blog con 3 primeros posts
### Fixed
- Layout roto en pantallas < 380px
```

- Escribir la entrada del changelog **en el mismo cambio** que lo genera, no reconstruirlo después desde `git log`. `git log` no es un changelog.

---

## 5. CI/CD con GitHub Actions

### CI — en cada PR y push a `main` (`.github/workflows/ci.yml`)

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run build
```

### CD — deploy automático al mergear a `main`

En este proyecto se usa **Cloudflare Workers Static Assets** con salida `dist/`. Producción se publica solo desde `main` o tags autorizados. Las ramas pueden generar **previews no productivas** si la integración está configurada; nunca se despliega producción desde una feature branch. Cualquier deploy manual requiere autorización explícita del dueño.

### Proteger `main` (obligatorio — bloquea el push directo)

En GitHub: **Settings → Branches → Add branch protection rule** (o "Protect a branch"):

1. **Branch name pattern:** `main`
2. ✅ **Require a pull request before merging** → esto es lo que bloquea el push directo a `main`
   - "Number of required approvals": **0** (proyecto personal: nadie más aprueba, pero el PR es obligatorio)
   - Desmarcar "Require review from Code Owners" si no hay CODEOWNERS
3. ✅ **Require status checks to pass before merging** → seleccionar el job de CI (ej. `check`) cuando aparezca al menos una vez
4. ✅ **Require branches to be up to date before merging** (recomendado: fuerza rebase/merge de main antes de fusionar)
5. ✅ **Do not allow force pushes** y ✅ **Do not allow deletions**
6. ✅ **Include administrators** ← crítico: sin esto, tú como admin podrías saltarte la regla
7. "Restrict who can merge": opcional, dejar solo al owner
8. **Create**

Para que las ramas se borren solas tras el merge: **Settings → General → "Automatically delete head branches"** ✅

---

## 6. Checklist para el agente

### Antes de tocar nada
- [ ] Confirmar que existe repo (`git status`). Si no: `git init`, rama `main`, primer commit con `.gitignore` + estructura base.
- [ ] `git pull` / verificar que `main` está actualizado antes de crear rama.

### Durante el trabajo
- [ ] Una rama corta por feature/fix, nacida de `main`.
- [ ] Commit por cada incremento verificado (feature → probar → commit).
- [ ] Mensajes Conventional Commits, describiendo el qué (y el por qué si no es obvio).
- [ ] Cero secrets, cero `node_modules`, cero artefactos de build en el diff.

### Antes de cada commit
- [ ] `git diff --staged` revisado completo
- [ ] Lint + build pasan
- [ ] El commit hace **una sola cosa lógica**
- [ ] Formato no mezclado con comportamiento

### Al entregar el PR (límite del trabajo del agente)
- [ ] PR abierto contra `main` con descripción completa: qué cambia, por qué, cómo probarlo, capturas si es UI
- [ ] CI en verde
- [ ] Diff del PR revisado (¿hice solo lo que pedía la tarea?)
- [ ] **STOP — no mergear, no aprobar, no cerrar el PR.** Notificar al dueño: "PR listo para revisión"
- [ ] Si el dueño pide cambios: corregir en la misma rama → push → responder comentarios → volver a esperar

### Al cerrar una versión (solo el dueño, o el agente si se le pide explícitamente tras el merge)
- [ ] Tag `vX.Y.Z` con mensaje
- [ ] CHANGELOG.md con entrada curada por impacto
- [ ] Deploy verificado en producción

---

## 7. Prohibiciones (red flags)

- ❌ **Merge del PR por parte del agente** (`gh pr merge`, `git merge` a `main`, API): el merge es decisión exclusiva del dueño tras revisar
- ❌ Aprobar o cerrar el propio PR
- ❌ Push directo a `main` sin PR (salvo el bootstrap inicial del repo)
- ❌ Force-push a `main` o ramas remotas compartidas
- ❌ Ramas de larga vida (>3 días) — dividir el trabajo en su lugar
- ❌ Commits gigantes multiconcern
- ❌ Mensajes `wip`, `fix`, `update`, `asdf`
- ❌ Commitear `.env` o secretos (si ocurrió: rotar la credencial inmediatamente, reescribir historia)
- ❌ Dejar cambios sin commitear acumulándose — cada slice verificado se commitea
- ❌ `git reset --hard` sin verificar antes `git stash` o que no hay trabajo valioso perdido
- ❌ Squashear *a posteriori* un historial desordenado en lugar de commitear limpio desde el inicio

---

## 8. Comandos de rescate útiles

```bash
git log --oneline -20                  # ver historial reciente
git revert <sha>                       # deshacer un commit (seguro, no reescribe historia)
git stash && git stash pop             # guardar trabajo en curso
git bisect start && git bisect bad && git bisect good <sha>   # encontrar commit que rompió algo
git blame <archivo>                    # última modificación línea a línea
```

---

*Última actualización: 2026-12-08. Actualizar este documento si cambian las convenciones, vía PR con commit `docs:`.*
