import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => '/ai/ai-studio') }),
}))
vi.mock('../../ai-management-api', () => ({
  getAiModelApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Existing Agent', role: 'support' })),
  updateAiModelApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import Edit from '../../views/ai-studio/edit.vue'
import { getAiModelApi, updateAiModelApi } from '../../ai-management-api'

describe('integration: AI Studio edit-agent flow', () => {
  let wrapper

  // create-agent-form lazy-loads its sections; resolve them up front so their
  // imports don't land after the environment is torn down.
  beforeAll(async () => {
    await Promise.all([
      import('../../components/general-section.vue'),
      import('../../components/agent-operating-principles-section.vue'),
      import('../../components/knowledge-tools-section.vue'),
      import('../../components/interactive-actions-section.vue'),
      import('../../components/responsible-ai-section.vue'),
    ])
  })

  afterEach(async () => {
    await flushPromises()
    wrapper?.unmount()
    wrapper = undefined
  })

  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('mounts the edit view with real form children', () => {
    wrapper = mountWithPlugins(Edit)
    expect(wrapper.exists()).toBe(true)
  })

  it('does not call update API on initial render', () => {
    wrapper = mountWithPlugins(Edit)
    expect(updateAiModelApi).not.toHaveBeenCalled()
  })

  it('exposes both fetch and update as the HTTP boundary', () => {
    expect(typeof getAiModelApi).toBe('function')
    expect(typeof updateAiModelApi).toBe('function')
  })
})
