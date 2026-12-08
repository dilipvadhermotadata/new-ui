import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/constants', () => ({ default: { PROJECT: 'project', TASK: 'task' } }))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: vi.fn((v) => `enc(${v})`) }))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: (...a) => ({ rel: a }),
  buildFlatQualificationStructure: (list) => ({ flat: list }),
}))
vi.mock('../../../project-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue('plain'),
  exportPlanningDataApi: vi.fn().mockResolvedValue('portal'),
}))

import { getEncryptedPassword } from '@/utils/password'
import { exportDataApi, exportPlanningDataApi } from '../../../project-api'
import { PLANNING_EXPORT_COLUMNS, exportPlanningTasks } from '../planning-export'

const base = { exportFormat: 'csv', enabled: false, columns: ['name', 'subject'] }

beforeEach(() => vi.clearAllMocks())

describe('planning-export', () => {
  it('exposes the task columns offered to the export drawer', () => {
    expect(PLANNING_EXPORT_COLUMNS).toHaveLength(12)
    expect(PLANNING_EXPORT_COLUMNS[0]).toBe('name')
    expect(PLANNING_EXPORT_COLUMNS).toContain('technicianId')
    expect(new Set(PLANNING_EXPORT_COLUMNS).size).toBe(PLANNING_EXPORT_COLUMNS.length)
  })

  it('uses the standard API and refModel qualification outside the portal', async () => {
    const res = await exportPlanningTasks(base, { projectId: 5, isPortal: false })
    expect(res).toBe('plain')
    expect(exportPlanningDataApi).not.toHaveBeenCalled()
    const { qualification, model, exportFormat } = exportDataApi.mock.calls[0][0]
    expect(model).toBe('task')
    expect(exportFormat).toBe('csv')
    expect(qualification.flat[0].rel).toEqual(['refId', 'in', [5], 'long', 'db'])
    expect(qualification.flat[1].rel).toEqual(['refModel', 'in', ['project'], 'enum', 'db'])
  })

  it('uses the planning API and task.refModel property qualification on the portal', async () => {
    const res = await exportPlanningTasks(base, { projectId: 5, isPortal: true })
    expect(res).toBe('portal')
    expect(exportDataApi).not.toHaveBeenCalled()
    const { qualification } = exportPlanningDataApi.mock.calls[0][0]
    expect(qualification.flat[1].rel).toEqual([
      'task.refModel',
      'in',
      ['project'],
      'enum',
      'property',
    ])
  })

  it('does not encrypt a password when the export is not protected', async () => {
    await exportPlanningTasks(base, { projectId: 1, attachmentPassword: 'pw' })
    expect(getEncryptedPassword).not.toHaveBeenCalled()
    expect(exportDataApi.mock.calls[0][0].attachmentPassword).toBe('')
  })

  it('encrypts the protected password when enabled, else the attachment password', async () => {
    await exportPlanningTasks(
      { ...base, enabled: true, protectedPassword: 'own' },
      { projectId: 1, attachmentPassword: 'pw' }
    )
    expect(exportDataApi.mock.calls[0][0].attachmentPassword).toBe('enc(own)')
    await exportPlanningTasks(
      { ...base, enabled: true },
      { projectId: 1, attachmentPassword: 'pw' }
    )
    expect(exportDataApi.mock.calls[1][0].attachmentPassword).toBe('enc(pw)')
  })

  it('maps columns to ordered propKeys', async () => {
    await exportPlanningTasks(base, { projectId: 1 })
    expect(exportDataApi.mock.calls[0][0].columns).toEqual([
      { propKey: 'name', orderNumber: 1 },
      { propKey: 'subject', orderNumber: 2 },
    ])
  })
})
