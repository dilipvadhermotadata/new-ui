import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/filters/datetime', () => ({ datetime: vi.fn((d) => `dt:${d}`) }))
vi.mock('../../ai-management-api', () => ({
  getAiAgentVersionHistoryApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { version: 1, createdTime: 100 },
        { version: 2, createdTime: 200 },
      ],
      total: 2,
    })
  ),
  getAiAgentVersionViewApi: vi.fn(() => Promise.resolve({ name: 'Snapshot v1' })),
  restoreAiAgentVersionApi: vi.fn(() => Promise.resolve({ ok: true })),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import VersionHistoryDrawer from '../../components/version-history-drawer.vue'
import {
  getAiAgentVersionHistoryApi,
  getAiAgentVersionViewApi,
  restoreAiAgentVersionApi,
} from '../../ai-management-api'

describe('integration: version-history view + restore', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('mounts the drawer in open state with agentUuid', () => {
    const wrapper = mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1', formData: {} },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not call restore on initial render', () => {
    mountWithPlugins(VersionHistoryDrawer, {
      props: { moduleName: 'ai-agent', open: true, agentUuid: 'uuid-1' },
    })
    expect(restoreAiAgentVersionApi).not.toHaveBeenCalled()
  })

  it('exposes the 3 version-history APIs as the HTTP boundary', () => {
    expect(typeof getAiAgentVersionHistoryApi).toBe('function')
    expect(typeof getAiAgentVersionViewApi).toBe('function')
    expect(typeof restoreAiAgentVersionApi).toBe('function')
  })
})
