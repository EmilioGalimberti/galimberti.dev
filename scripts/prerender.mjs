#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build as viteBuild } from 'vite'

/**
 * Prerender estático en build (F012, D021).
 *
 * 1. Compila `src/app/entry-server.tsx` en un directorio temporal (`.prerender-tmp`)
 *    usando el mismo `vite.config.ts` (MDX + validación de contenido incluidos).
 * 2. Toma `dist/index.html` como plantilla y genera HTML estático con contenido
 *    real para:
 *    - `/` → `dist/index.html`
 *    - `/articulos/<slug>` (solo publicados) → `dist/articulos/<slug>/index.html`
 *    - Fallback 404 → `dist/404.html` (consumido por Cloudflare `not_found_handling: "404-page"`)
 * 3. Elimina `.prerender-tmp` al finalizar para mantener `dist/` y el workspace limpios.
 */

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(scriptDir, '..')
const distDir = path.join(rootDir, 'dist')
const ssrOutDir = path.join(rootDir, '.prerender-tmp')
const templatePath = path.join(distDir, 'index.html')

function escapeHtmlAttr(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeHtmlText(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeInlineJsonScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function stripHeroImagePreloads(html) {
  return html
    .replace(/\s*<!--[\s\S]*?heroBuckets[\s\S]*?-->/gi, '')
    .replace(
      /\s*<link\b[^>]*\brel="preload"[^>]*\bas="image"[^>]*\/images\/hero\/[^>]*\/?>/gi,
      '',
    )
}

function injectMetadataAndRoot(template, rendered, { routeMarker, stripHeroPreloads }) {
  let output = stripHeroPreloads ? stripHeroImagePreloads(template) : template

  if (!/<title>[\s\S]*?<\/title>/i.test(output)) {
    throw new Error('La plantilla dist/index.html no contiene una etiqueta <title>.')
  }
  output = output.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtmlText(rendered.title)}</title>`,
  )

  const descriptionTag = `<meta name="description" content="${escapeHtmlAttr(rendered.description)}" />`
  if (/<meta\s+name="description"[^>]*>/i.test(output)) {
    output = output.replace(/<meta\s+name="description"[^>]*>/i, descriptionTag)
  } else {
    output = output.replace(/<\/head>/i, `    ${descriptionTag}\n  </head>`)
  }

  const rootMarker = '<div id="root"></div>'
  if (!output.includes(rootMarker)) {
    throw new Error('La plantilla dist/index.html no contiene <div id="root"></div>.')
  }

  const hydrationScript =
    rendered.hydrationData !== null
      ? `\n    <script>if((location.pathname.replace(/\\/+$/,'')||'/')===${escapeInlineJsonScript(routeMarker)}){window.__staticRouterHydrationData=JSON.parse(${escapeInlineJsonScript(JSON.stringify(rendered.hydrationData))});}</script>`
      : ''

  output = output.replace(
    rootMarker,
    `<div id="root" data-prerender-route="${escapeHtmlAttr(routeMarker)}">${rendered.html}</div>${hydrationScript}`,
  )

  return output
}

function outputPathForRoute(routePath) {
  if (routePath === '/') return path.join(distDir, 'index.html')
  const segments = routePath.replace(/^\/+/, '').split('/').filter(Boolean)
  return path.join(distDir, ...segments, 'index.html')
}

function assertNonEmptyPrerender(routePath, rendered) {
  if (!rendered.html || rendered.html.trim().length === 0) {
    throw new Error(`El prerender de "${routePath}" devolvió HTML vacío.`)
  }
  if (!rendered.html.includes('<main') || !rendered.html.includes('<h1')) {
    throw new Error(`El prerender de "${routePath}" no contiene <main> o <h1>.`)
  }
}

async function runPrerender() {
  if (!existsSync(templatePath)) {
    throw new Error('Falta dist/index.html. Ejecutá `vite build` antes de prerenderizar.')
  }

  const template = readFileSync(templatePath, 'utf8')

  try {
    await viteBuild({
      root: rootDir,
      logLevel: 'warn',
      build: {
        ssr: path.join(rootDir, 'src/app/entry-server.tsx'),
        outDir: ssrOutDir,
        emptyOutDir: true,
        rollupOptions: {
          output: {
            entryFileNames: 'entry-server.js',
          },
        },
      },
    })

    const serverEntryPath = path.join(ssrOutDir, 'entry-server.js')
    const serverEntry = await import(pathToFileURL(serverEntryPath).href)

    const routesToPrerender = serverEntry.getPrerenderRoutes()
    if (!Array.isArray(routesToPrerender) || routesToPrerender.length === 0) {
      throw new Error('getPrerenderRoutes() no devolvió rutas para prerenderizar.')
    }

    let articleCount = 0

    for (const routePath of routesToPrerender) {
      const rendered = await serverEntry.renderRoute(routePath)
      if (rendered.status !== 200) {
        throw new Error(
          `La ruta publicable "${routePath}" devolvió estado ${rendered.status} durante el prerender.`,
        )
      }
      assertNonEmptyPrerender(routePath, rendered)

      const isHome = routePath === '/'
      const html = injectMetadataAndRoot(template, rendered, {
        routeMarker: routePath,
        stripHeroPreloads: !isHome,
      })

      const targetPath = outputPathForRoute(routePath)
      mkdirSync(path.dirname(targetPath), { recursive: true })
      writeFileSync(targetPath, html, 'utf8')
      if (!isHome) articleCount += 1
    }

    const rendered404 = await serverEntry.renderRoute('/404')
    if (rendered404.status !== 404) {
      throw new Error(`La página 404 devolvió estado ${rendered404.status} en lugar de 404.`)
    }
    assertNonEmptyPrerender('/404', rendered404)

    const html404 = injectMetadataAndRoot(template, rendered404, {
      routeMarker: '__404__',
      stripHeroPreloads: true,
    })
    writeFileSync(path.join(distDir, '404.html'), html404, 'utf8')

    const totalFiles = 1 + articleCount + 1
    console.log(
      `prerender OK: ${totalFiles} archivos HTML generados (home + ${articleCount} artículos + 404).`,
    )
  } finally {
    rmSync(ssrOutDir, { recursive: true, force: true })
  }
}

runPrerender().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
