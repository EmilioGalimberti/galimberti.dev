// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'

const testDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(testDir, '../..')
const validatorPath = path.join(repoRoot, 'scripts', 'validate-features.mjs')

type Feature = {
  id: string
  title: string
  description: string
  phase: string
  mvp: boolean
  status: string
  dependsOn: string[]
  acceptanceCriteria: string[]
  verification: string[]
  docs: string[]
  approval: Record<string, unknown> | null
}

type Backlog = {
  schemaVersion: number
  project: string
  updatedAt: string
  currentFeatureId: string | null
  policy: Record<string, unknown>
  features: Feature[]
}

const sandboxes: string[] = []

function feature(id: string, status: string = 'pending'): Feature {
  return {
    id,
    title: `Feature ${id}`,
    description: 'Descripción de prueba.',
    phase: 'foundation',
    mvp: true,
    status,
    dependsOn: [],
    acceptanceCriteria: ['Criterio de prueba.'],
    verification: ['Verificación de prueba.'],
    docs: ['docs/fixture.md'],
    approval: null,
  }
}

function backlogWith(features: Feature[], currentFeatureId: string | null = null): Backlog {
  return {
    schemaVersion: 1,
    project: 'galimberti.dev',
    updatedAt: '2026-12-10',
    currentFeatureId,
    policy: {
      userSelectsFeature: true,
      oneFeatureAtATime: true,
      autoSelectNextFeature: false,
      doneRequiresExplicitUserApproval: true,
      validStatuses: ['pending', 'in_progress', 'blocked', 'review', 'done'],
      userOnlyStatus: 'done',
    },
    features,
  }
}

/** Copia el validador real a un directorio temporario con un backlog dado. */
function runValidatorOn(backlog: Backlog): { status: number | null; output: string } {
  const dir = mkdtempSync(path.join(tmpdir(), 'galimberti-backlog-'))
  sandboxes.push(dir)
  mkdirSync(path.join(dir, 'scripts'), { recursive: true })
  mkdirSync(path.join(dir, 'docs'), { recursive: true })
  writeFileSync(path.join(dir, 'docs', 'fixture.md'), '# Fixture de prueba\n')
  cpSync(validatorPath, path.join(dir, 'scripts', 'validate-features.mjs'))
  writeFileSync(path.join(dir, 'features_list.json'), `${JSON.stringify(backlog, null, 2)}\n`)

  const result = spawnSync(process.execPath, [path.join(dir, 'scripts', 'validate-features.mjs')], {
    encoding: 'utf8',
  })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

afterAll(() => {
  for (const dir of sandboxes) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('validador del backlog (npm run validate:features)', () => {
  it('acepta el features_list.json real del proyecto', () => {
    const result = spawnSync(process.execPath, [validatorPath], { encoding: 'utf8' })
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`

    expect(result.status).toBe(0)
    expect(output).toContain('features_list.json OK')
  })

  it('acepta un fixture base, así que los casos siguientes fallan por su mutación', () => {
    expect(runValidatorOn(backlogWith([feature('F001')]))).toMatchObject({ status: 0 })
  })

  it('rechaza IDs duplicados', () => {
    const { status, output } = runValidatorOn(backlogWith([feature('F001'), feature('F001')]))

    expect(status).toBe(1)
    expect(output).toContain('id duplicado')
  })

  it('exige approval cuando una feature está done', () => {
    const done = { ...feature('F002', 'done'), approval: null }
    const { status, output } = runValidatorOn(backlogWith([done]))

    expect(status).toBe(1)
    expect(output).toContain('done requiere un objeto approval')
  })

  it('no permite dos features in_progress', () => {
    const { status, output } = runValidatorOn(
      backlogWith([feature('F003', 'in_progress'), feature('F004', 'in_progress')], 'F003'),
    )

    expect(status).toBe(1)
    expect(output).toContain('Solo puede haber una feature in_progress')
  })

  it('exige que currentFeatureId apunte a una feature activa', () => {
    const { status, output } = runValidatorOn(backlogWith([feature('F005')], 'F005'))

    expect(status).toBe(1)
    expect(output).toContain('requiere estado in_progress, blocked o review')
  })

  it('rechaza dependencias inexistentes', () => {
    const orphan = { ...feature('F006'), dependsOn: ['F999'] }
    const { status, output } = runValidatorOn(backlogWith([orphan]))

    expect(status).toBe(1)
    expect(output).toContain('dependencia inexistente')
  })
})
