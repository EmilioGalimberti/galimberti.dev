/**
 * Geometría vectorial estática del árbol narrativo (F016, D005).
 *
 * Separación de responsabilidades (`docs/ARCHITECTURE.md`, `docs/TREE.md`):
 * - Este módulo contiene únicamente las curvas estructurales del arte SVG en el
 *   sistema de coordenadas de `TREE_VIEWBOX` (`0 0 1000 900`), elevadas fuera de
 *   los componentes React para evitar trabajo repetido en cada render.
 * - Cada path está identificado por capa (`strata`, `raices`, `tronco`, `ramas`),
 *   enlazado con continuidad tangente C¹ en cuello y horquilla, y orientado en el
 *   sentido natural de crecimiento (abajo → arriba y centro → copa) para que F019
 *   pueda animarlo con `stroke-dasharray` y `stroke-dashoffset`.
 * - No contiene textos editoriales ni slugs de artículos: los anclajes y halos
 *   de frutos se generan dinámicamente desde `src/lib/tree.ts` (`F015`).
 */

export const TREE_LAYER_ORDER = [
  'strata',
  'raices',
  'tronco',
  'ramas',
  'frutos',
  'anclajes',
] as const

export type TreeLayerId = (typeof TREE_LAYER_ORDER)[number]

export type TreeArtworkLayerId = 'strata' | 'raices' | 'tronco' | 'ramas'

export type TreePathKind =
  | 'strata-horizon'
  | 'strata-guide'
  | 'strata-axis'
  | 'raiz-primary'
  | 'raiz-spine'
  | 'raiz-secondary'
  | 'tronco-contour'
  | 'tronco-spine'
  | 'tronco-spur'
  | 'rama-canopy'
  | 'rama-primary'
  | 'rama-spine'
  | 'rama-secondary'

export type TreePathSegment = {
  readonly id: string
  readonly layer: TreeArtworkLayerId
  readonly kind: TreePathKind
  readonly d: string
  /** ID del nodo en `src/data/tree.ts` al que conecta físicamente este trazo. */
  readonly targetNodeId?: string
  /** Extremo del path que coincide con `node.position` para verificación automática. */
  readonly anchorAt?: 'start' | 'end'
}

export type TreeBandDiagramLabel = {
  readonly section: 'fruto' | 'tronco' | 'raiz'
  readonly label: string
  readonly x: number
  readonly y: number
}

/**
 * Etiquetas discretas de plano arquitectónico dentro del margen izquierdo del
 * `viewBox` (visibles en desktop/tablet; ocultas en mobile angosto donde la
 * leyenda HTML asume toda la lectura).
 */
export const TREE_DIAGRAM_BAND_LABELS: readonly TreeBandDiagramLabel[] = [
  { section: 'fruto', label: 'Frutos', x: 90, y: 152 },
  { section: 'tronco', label: 'Tronco', x: 90, y: 486 },
  { section: 'raiz', label: 'Raíces', x: 90, y: 742 },
]

/**
 * Capas de referencia (horizonte partido alrededor del cuello del tronco,
 * transición de copa y ejes de plomada) para leer las tres bandas sin depender
 * del color.
 */
export const TREE_STRATA_PATHS: readonly TreePathSegment[] = [
  {
    id: 'strata-ground-left',
    layer: 'strata',
    kind: 'strata-horizon',
    d: 'M 90 665 H 448',
  },
  {
    id: 'strata-ground-right',
    layer: 'strata',
    kind: 'strata-horizon',
    d: 'M 552 665 H 910',
  },
  {
    id: 'strata-crown-left',
    layer: 'strata',
    kind: 'strata-guide',
    d: 'M 90 315 H 204',
  },
  {
    id: 'strata-crown-right',
    layer: 'strata',
    kind: 'strata-guide',
    d: 'M 796 315 H 910',
  },
  {
    id: 'strata-axis-top',
    layer: 'strata',
    kind: 'strata-axis',
    d: 'M 500 56 V 84',
  },
  {
    id: 'strata-axis-bottom',
    layer: 'strata',
    kind: 'strata-axis',
    d: 'M 500 854 V 876',
  },
]

/**
 * Raíces: trazadas desde las puntas inferiores hacia el cuello del tronco
 * (`476/500/524, 665`) con tangencia C¹ hacia las fibras del tronco.
 */
export const TREE_ROOT_PATHS: readonly TreePathSegment[] = [
  {
    id: 'raiz-left-outer',
    layer: 'raices',
    kind: 'raiz-secondary',
    d: 'M 168 790 C 198 768 222 754 250 745',
    targetNodeId: 'raiz-curiosidad',
    anchorAt: 'end',
  },
  {
    id: 'raiz-left-feeder',
    layer: 'raices',
    kind: 'raiz-secondary',
    d: 'M 332 814 C 354 780 374 748 392 717',
  },
  {
    id: 'raiz-left-primary',
    layer: 'raices',
    kind: 'raiz-primary',
    d: 'M 250 745 C 350 738 452 705 476 665',
    targetNodeId: 'raiz-curiosidad',
    anchorAt: 'start',
  },
  {
    id: 'raiz-center-left',
    layer: 'raices',
    kind: 'raiz-secondary',
    d: 'M 454 844 C 470 826 484 812 500 795',
    targetNodeId: 'raiz-orden',
    anchorAt: 'end',
  },
  {
    id: 'raiz-center-right',
    layer: 'raices',
    kind: 'raiz-secondary',
    d: 'M 548 846 C 532 826 516 812 500 795',
    targetNodeId: 'raiz-orden',
    anchorAt: 'end',
  },
  {
    id: 'raiz-center-primary',
    layer: 'raices',
    kind: 'raiz-spine',
    d: 'M 500 795 C 495 752 505 708 500 665',
    targetNodeId: 'raiz-orden',
    anchorAt: 'start',
  },
  {
    id: 'raiz-right-outer',
    layer: 'raices',
    kind: 'raiz-secondary',
    d: 'M 832 786 C 804 766 778 753 750 745',
    targetNodeId: 'raiz-equipo',
    anchorAt: 'end',
  },
  {
    id: 'raiz-right-feeder',
    layer: 'raices',
    kind: 'raiz-secondary',
    d: 'M 668 814 C 646 780 626 748 608 717',
  },
  {
    id: 'raiz-right-primary',
    layer: 'raices',
    kind: 'raiz-primary',
    d: 'M 750 745 C 652 736 548 705 524 665',
    targetNodeId: 'raiz-equipo',
    anchorAt: 'start',
  },
]

/**
 * Tronco: tres fibras continuas (contorno izquierdo, médula central en acento
 * y contorno derecho) más cuatro brotes curvos hacia los hitos del tronco.
 */
export const TREE_TRUNK_PATHS: readonly TreePathSegment[] = [
  {
    id: 'tronco-contour-left',
    layer: 'tronco',
    kind: 'tronco-contour',
    d: 'M 476 665 C 491 640 490 565 490 490 C 490 415 492 358 474 318',
  },
  {
    id: 'tronco-contour-right',
    layer: 'tronco',
    kind: 'tronco-contour',
    d: 'M 524 665 C 509 640 510 565 510 490 C 510 415 508 358 526 318',
  },
  {
    id: 'tronco-spine-center',
    layer: 'tronco',
    kind: 'tronco-spine',
    d: 'M 500 665 C 496 575 504 475 498 395 C 496 362 500 338 500 315',
  },
  {
    id: 'tronco-spur-fundamentos',
    layer: 'tronco',
    kind: 'tronco-spur',
    d: 'M 485 642 C 476 622 456 614 430 610',
    targetNodeId: 'tronco-fundamentos',
    anchorAt: 'end',
  },
  {
    id: 'tronco-spur-modelado',
    layer: 'tronco',
    kind: 'tronco-spur',
    d: 'M 510 568 C 516 544 542 536 575 530',
    targetNodeId: 'tronco-modelado',
    anchorAt: 'end',
  },
  {
    id: 'tronco-spur-flujo-web',
    layer: 'tronco',
    kind: 'tronco-spur',
    d: 'M 490 484 C 484 460 458 452 425 445',
    targetNodeId: 'tronco-flujo-web',
    anchorAt: 'end',
  },
  {
    id: 'tronco-spur-calidad',
    layer: 'tronco',
    kind: 'tronco-spur',
    d: 'M 512 404 C 520 380 542 372 570 365',
    targetNodeId: 'tronco-calidad',
    anchorAt: 'end',
  },
]

/**
 * Ramas: tres ramas principales con salida tangente C¹ desde la horquilla de la
 * copa hacia los frutos, más brotes secundarios despejados de los halos.
 */
export const TREE_BRANCH_PATHS: readonly TreePathSegment[] = [
  {
    id: 'rama-canopy-arc',
    layer: 'ramas',
    kind: 'rama-canopy',
    d: 'M 162 276 C 185 112 340 72 500 72 C 660 72 815 112 838 276',
  },
  {
    id: 'rama-left-primary',
    layer: 'ramas',
    kind: 'rama-primary',
    d: 'M 474 318 C 456 278 360 264 240 245',
    targetNodeId: 'fruto-organizador',
    anchorAt: 'end',
  },
  {
    id: 'rama-left-upper-twig',
    layer: 'ramas',
    kind: 'rama-secondary',
    d: 'M 395 274 C 378 228 352 192 318 164',
  },
  {
    id: 'rama-left-outer-sprig',
    layer: 'ramas',
    kind: 'rama-secondary',
    d: 'M 330 260 C 300 222 254 192 198 174',
  },
  {
    id: 'rama-center-primary',
    layer: 'ramas',
    kind: 'rama-spine',
    d: 'M 500 315 C 495 260 505 205 500 150',
    targetNodeId: 'fruto-agenda',
    anchorAt: 'end',
  },
  {
    id: 'rama-center-left-sprig',
    layer: 'ramas',
    kind: 'rama-secondary',
    d: 'M 499 242 C 478 200 448 166 414 134',
  },
  {
    id: 'rama-center-right-sprig',
    layer: 'ramas',
    kind: 'rama-secondary',
    d: 'M 501 236 C 522 196 552 162 586 132',
  },
  {
    id: 'rama-right-primary',
    layer: 'ramas',
    kind: 'rama-primary',
    d: 'M 526 318 C 544 278 640 262 760 245',
    targetNodeId: 'fruto-catalogo',
    anchorAt: 'end',
  },
  {
    id: 'rama-right-upper-twig',
    layer: 'ramas',
    kind: 'rama-secondary',
    d: 'M 605 273 C 622 226 648 190 682 162',
  },
  {
    id: 'rama-right-outer-sprig',
    layer: 'ramas',
    kind: 'rama-secondary',
    d: 'M 670 259 C 700 220 746 190 802 172',
  },
]

export const ALL_TREE_ARTWORK_PATHS: readonly TreePathSegment[] = [
  ...TREE_STRATA_PATHS,
  ...TREE_ROOT_PATHS,
  ...TREE_TRUNK_PATHS,
  ...TREE_BRANCH_PATHS,
]
