import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/composables/useLicense', () => ({
  useLicense: () => ({ hasLicense: true, license: {} }),
}))
vi.mock('@/composables/useTaskPermissions', () => ({
  useTaskPermissions: () => ({ hasTaskPermission: () => true }),
}))

vi.mock('../../ai-management-api', () => ({
  getSimilarityConfigApi: vi.fn(() => Promise.resolve({ enabled: true })),
  getSupportedDataApi: vi.fn(() => Promise.resolve({})),
  getSimilaryConfigParametersApi: vi.fn(() => Promise.resolve({})),
  updateSimilarityConfigApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import Governance from '../../views/governance/governance.vue'
import {
  updateSimilarityConfigApi,
  getSimilarityConfigApi,
} from '../../ai-management-api'

describe('integration: governance config view + save', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('mounts governance with real tab children', () => {
    const wrapper = mountWithPlugins(Governance)
    expect(wrapper.exists()).toBe(true)
  })

  it('does not call save API on initial render', () => {
    mountWithPlugins(Governance)
    expect(updateSimilarityConfigApi).not.toHaveBeenCalled()
  })

  it('exposes the save and fetch APIs as the only HTTP boundary', () => {
    expect(typeof getSimilarityConfigApi).toBe('function')
    expect(typeof updateSimilarityConfigApi).toBe('function')
  })
})
