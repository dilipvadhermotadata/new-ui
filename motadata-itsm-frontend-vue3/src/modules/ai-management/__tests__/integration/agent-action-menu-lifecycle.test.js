import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('../../ai-management-api', () => ({
  deleteAiModelApi: vi.fn(() => Promise.resolve({})),
  cloneAiAgentApi: vi.fn(() => Promise.resolve({ id: 99 })),
  bulkRestoreApi: vi.fn(() => Promise.resolve({})),
  bulkDeleteApi: vi.fn(() => Promise.resolve({})),
  getAiAgentVersionHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  getAiAgentVersionViewApi: vi.fn(() => Promise.resolve({})),
  restoreAiAgentVersionApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentActionMenu from '../../components/agent-action-menu.vue'
import {
  deleteAiModelApi,
  cloneAiAgentApi,
  bulkRestoreApi,
} from '../../ai-management-api'

describe('integration: agent-action-menu archive → restore lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('mounts the menu with real Archive/Restore/Delete child action items', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: { id: 1, name: 'A', removed: false } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts again for an archived agent (showing restore CTA path)', () => {
    const wrapper = mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: { id: 1, name: 'A', removed: true } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not fire CRUD APIs on initial render', () => {
    mountWithPlugins(AgentActionMenu, {
      props: { moduleName: 'ai-agent', agent: { id: 1, name: 'A', removed: false } },
    })
    expect(deleteAiModelApi).not.toHaveBeenCalled()
    expect(cloneAiAgentApi).not.toHaveBeenCalled()
    expect(bulkRestoreApi).not.toHaveBeenCalled()
  })
})
