import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import {
  patchCategoryOptions,
  patchSeverityOptions,
  commandStateOptions,
  patchApprovalStatusOptions,
  patchDownloadStatusOptions,
  patchTestStatusOptions,
  testStatusOptions,
  rebootBehaviourOptions,
  manualPatchplatform,
  patchSourceOptions,
  patchStatusOptions,
  patchUploadStatusOptions,
  patchArchitectureOptions,
  patchTypeOptions,
} from '../options-map'

describe('options-map', () => {
  it('patchCategoryOptions returns 9 options with key/value/text', () => {
    const opts = patchCategoryOptions()
    expect(opts).toHaveLength(9)
    expect(opts[0]).toMatchObject({ key: 'tools', value: 'tools', text: 'Tools' })
  })

  it('patchSeverityOptions returns 5 options each with a color', () => {
    const opts = patchSeverityOptions()
    expect(opts).toHaveLength(5)
    opts.forEach((o) => expect(o.color).toBeDefined())
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('critical')
    expect(keys).toContain('low')
  })

  it('commandStateOptions returns 12 options', () => {
    expect(commandStateOptions()).toHaveLength(12)
  })

  it('patchApprovalStatusOptions returns 3 options with colors', () => {
    const opts = patchApprovalStatusOptions()
    expect(opts).toHaveLength(3)
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('not_approved')
    expect(keys).toContain('approved')
    expect(keys).toContain('declined')
  })

  it('patchDownloadStatusOptions returns 5 options', () => {
    expect(patchDownloadStatusOptions()).toHaveLength(5)
  })

  it('patchTestStatusOptions returns 4 options', () => {
    expect(patchTestStatusOptions()).toHaveLength(4)
  })

  it('testStatusOptions returns 4 options', () => {
    const opts = testStatusOptions()
    expect(opts).toHaveLength(4)
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('pending')
    expect(keys).toContain('success')
  })

  it('rebootBehaviourOptions returns 3 options each with singleValueSelection true', () => {
    const opts = rebootBehaviourOptions()
    expect(opts).toHaveLength(3)
    opts.forEach((o) => expect(o.singleValueSelection).toBe(true))
  })

  it('manualPatchplatform returns Windows option', () => {
    const opts = manualPatchplatform()
    expect(opts).toHaveLength(1)
    expect(opts[0]).toMatchObject({ text: 'Windows', key: 'windows' })
  })

  it('patchSourceOptions returns 2 options', () => {
    expect(patchSourceOptions()).toHaveLength(2)
  })

  it('patchStatusOptions returns draft and published', () => {
    const opts = patchStatusOptions()
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('draft')
    expect(keys).toContain('published')
  })

  it('patchUploadStatusOptions returns 2 options', () => {
    expect(patchUploadStatusOptions()).toHaveLength(2)
  })

  it('patchArchitectureOptions returns 32 BIT and 64 BIT', () => {
    const opts = patchArchitectureOptions()
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('bit_32')
    expect(keys).toContain('bit_64')
  })

  it('patchTypeOptions returns os_patch and third_party', () => {
    const opts = patchTypeOptions()
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('os_patch')
    expect(keys).toContain('third_party')
  })
})
