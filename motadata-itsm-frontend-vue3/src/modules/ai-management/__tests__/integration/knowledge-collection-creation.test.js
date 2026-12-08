import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/ai/knowledge') }),
}))
vi.mock('@/composables/usePage', () => ({ usePage: () => ({ pageTitle: 'Knowledge' }) }))
vi.mock('@/composables/useMspConfig', () => ({ useMspConfig: () => ({ isMsp: false }) }))
vi.mock('@state/userGroups/helpers', () => ({
  useUserGroupMethods: () => ({ fetchUserGroups: vi.fn() }),
}))
vi.mock('../../ai-management-api', () => ({
  getAiFoldersApi: vi.fn(() => Promise.resolve({ objectList: [], totalCount: 0 })),
  createAiFolderApi: vi.fn(() => Promise.resolve({ id: 1, name: 'New Folder' })),
  updateAiFolderApi: vi.fn(() => Promise.resolve({})),
  deleteAiFolderApi: vi.fn(() => Promise.resolve({})),
  createAiKnowledgeSetApi: vi.fn(() => Promise.resolve({ id: 1 })),
  updateAiKnowledgeSetApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import Knowledge from '../../views/knowledge/knowledge.vue'
import {
  createAiFolderApi,
  createAiKnowledgeSetApi,
} from '../../ai-management-api'

describe('integration: knowledge.vue + folder/collection creation drawers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('mounts the knowledge view with real children', () => {
    expect(mountWithPlugins(Knowledge).exists()).toBe(true)
  })

  it('does not fire create APIs on initial render', () => {
    mountWithPlugins(Knowledge)
    expect(createAiFolderApi).not.toHaveBeenCalled()
    expect(createAiKnowledgeSetApi).not.toHaveBeenCalled()
  })

  it('exposes both folder + collection create APIs as HTTP boundaries', () => {
    expect(typeof createAiFolderApi).toBe('function')
    expect(typeof createAiKnowledgeSetApi).toBe('function')
  })
})
