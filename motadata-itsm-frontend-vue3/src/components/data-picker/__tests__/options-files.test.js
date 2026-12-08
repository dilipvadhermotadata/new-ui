import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock translators before importing option files
vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
}))

import { ApprovalStatusOptions, CheckerApprovalStatusOptions } from '../approval-status-options'
import { OriginOptions } from '../origin-options'
import { ProjectSourceOptions } from '../project-source-options'
import { SupportLevelOptions } from '../support-level-options'

describe('approval-status-options.js', () => {
  it('ApprovalStatusOptions returns an array of options', () => {
    const options = ApprovalStatusOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBeGreaterThan(0)
  })

  it('ApprovalStatusOptions includes expected statuses', () => {
    const options = ApprovalStatusOptions()
    const keys = options.map((o) => o.key)
    expect(keys).toContain('not_requested')
    expect(keys).toContain('pending')
    expect(keys).toContain('approved')
    expect(keys).toContain('rejected')
    expect(keys).toContain('ignored')
    expect(keys).toContain('pre_approved')
    expect(keys).toContain('referred_back')
  })

  it('each option has id, key, and text properties', () => {
    const options = ApprovalStatusOptions()
    options.forEach((opt) => {
      expect(opt).toHaveProperty('id')
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('text')
    })
  })

  it('id and key match for each option', () => {
    const options = ApprovalStatusOptions()
    options.forEach((opt) => {
      expect(opt.id).toBe(opt.key)
    })
  })

  it('CheckerApprovalStatusOptions returns pending and completed', () => {
    const options = CheckerApprovalStatusOptions()
    expect(options).toHaveLength(2)
    expect(options[0].key).toBe('pending')
    expect(options[1].key).toBe('completed')
  })
})

describe('origin-options.js', () => {
  it('OriginOptions returns an array of options', () => {
    const options = OriginOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBeGreaterThan(0)
  })

  it('OriginOptions includes expected origins', () => {
    const options = OriginOptions()
    const keys = options.map((o) => o.key)
    expect(keys).toContain('manual')
    expect(keys).toContain('discovery')
    expect(keys).toContain('agent')
    expect(keys).toContain('csv_imported')
    expect(keys).toContain('excel_imported')
    expect(keys).toContain('purchase')
    expect(keys).toContain('sccm')
    expect(keys).toContain('poller')
  })

  it('each option has id, key, and text properties', () => {
    const options = OriginOptions()
    options.forEach((opt) => {
      expect(opt).toHaveProperty('id')
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('text')
    })
  })

  it('id and key match for each option', () => {
    const options = OriginOptions()
    options.forEach((opt) => {
      expect(opt.id).toBe(opt.key)
    })
  })
})

describe('project-source-options.js', () => {
  it('ProjectSourceOptions returns an array of options', () => {
    const options = ProjectSourceOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBeGreaterThan(0)
  })

  it('ProjectSourceOptions includes expected sources', () => {
    const options = ProjectSourceOptions()
    const keys = options.map((o) => o.key)
    expect(keys).toContain('manual')
    expect(keys).toContain('csv')
    expect(keys).toContain('excel')
    expect(keys).toContain('mpp')
    expect(keys).toContain('clone')
  })

  it('each option has id, key, and text properties', () => {
    const options = ProjectSourceOptions()
    options.forEach((opt) => {
      expect(opt).toHaveProperty('id')
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('text')
    })
  })

  it('id and key match for each option', () => {
    const options = ProjectSourceOptions()
    options.forEach((opt) => {
      expect(opt.id).toBe(opt.key)
    })
  })

  it('returns exactly 5 options', () => {
    const options = ProjectSourceOptions()
    expect(options).toHaveLength(5)
  })
})

describe('support-level-options.js', () => {
  it('SupportLevelOptions returns an array of options', () => {
    const options = SupportLevelOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBeGreaterThan(0)
  })

  it('SupportLevelOptions includes tier0 through tier4', () => {
    const options = SupportLevelOptions()
    const keys = options.map((o) => o.key)
    expect(keys).toContain('tier0')
    expect(keys).toContain('tier1')
    expect(keys).toContain('tier2')
    expect(keys).toContain('tier3')
    expect(keys).toContain('tier4')
  })

  it('each option has id, key, and text properties', () => {
    const options = SupportLevelOptions()
    options.forEach((opt) => {
      expect(opt).toHaveProperty('id')
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('text')
    })
  })

  it('id and key match for each option', () => {
    const options = SupportLevelOptions()
    options.forEach((opt) => {
      expect(opt.id).toBe(opt.key)
    })
  })

  it('returns exactly 5 options', () => {
    const options = SupportLevelOptions()
    expect(options).toHaveLength(5)
  })

  it('text contains tier label with number', () => {
    const options = SupportLevelOptions()
    options.forEach((opt, i) => {
      expect(opt.text).toContain(`${i}`)
    })
  })
})
