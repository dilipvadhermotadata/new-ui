import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/patch-management/patch-management-api', () => ({
  deleteComputerApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/computer/computer-api', () => ({
  updateAdminCredentialApi: vi.fn(() => Promise.resolve({ successCount: 1, failed: [] })),
}))

import BulkActions from '@/modules/asset-management/components/endpoint-scope/bulk-actions.vue'
import { updateAdminCredentialApi } from '@/modules/computer/computer-api'

describe('BulkActions (endpoint-scope)', () => {
  let wrapper
  const selectedItemIds = [1, 2, 3]
  const toggleSelectAll = vi.fn()
  const refreshList = vi.fn()

  function createWrapper(props = {}) {
    return shallowMount(BulkActions, {
      props: { selectedItemIds, toggleSelectAll, refreshList, showNote: false, ...props },
      global: { plugins: [createPinia()] },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = createWrapper()
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts required props', () => {
    expect(wrapper.props('selectedItemIds')).toEqual(selectedItemIds)
    expect(wrapper.props('showNote')).toBe(false)
  })

  it('renders BulkActionMenu', () => {
    expect(wrapper.findComponent({ name: 'BulkActionMenu' }).exists()).toBe(true)
  })

  it('BulkActionMenu has delete action', () => {
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.props('actions')).toContain('delete')
  })

  it('bulkDelete calls refreshList after delete', async () => {
    const { deleteComputerApi } = await import('@/modules/patch-management/patch-management-api')
    await wrapper.vm.bulkDelete()
    expect(deleteComputerApi).toHaveBeenCalledWith(selectedItemIds)
    expect(refreshList).toHaveBeenCalled()
  })

  // ── Credential action (CRED_001 §2) ──
  describe('Credential action', () => {
    it('does not offer Credential when selection has no macOS endpoint', () => {
      const w = createWrapper({
        selectedItemFullDetails: [
          { id: 1, platform: 'windows' },
          { id: 2, platform: 'linux' },
        ],
      })
      const menu = w.findComponent({ name: 'BulkActionMenu' })
      expect(menu.props('actions')).toEqual(['delete'])
    })

    it('offers Credential when at least one macOS endpoint is selected', () => {
      const w = createWrapper({
        selectedItemFullDetails: [
          { id: 1, platform: 'windows' },
          { id: 2, platform: 'mac' },
        ],
      })
      const menu = w.findComponent({ name: 'BulkActionMenu' })
      expect(menu.props('actions')).toEqual(['credential', 'delete'])
    })

    it('does not offer Credential with no selectedItemFullDetails at all', () => {
      const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
      expect(menu.props('actions')).toEqual(['delete'])
    })

    it('updateCredential saves only against the macOS endpoints in the selection', () => {
      const w = createWrapper({
        selectedItemFullDetails: [
          { id: 1, platform: 'windows' },
          { id: 2, platform: 'mac' },
          { id: 3, platform: 'MAC' },
        ],
      })
      w.vm.updateCredential({ adminUserName: 'admin', adminPassword: 'secret' })
      expect(updateAdminCredentialApi).toHaveBeenCalledWith([2, 3], {
        adminUserName: 'admin',
        adminPassword: 'secret',
      })
    })

    it('handleCredentialDone refreshes the list', () => {
      wrapper.vm.handleCredentialDone()
      expect(refreshList).toHaveBeenCalled()
    })

    it('handleCredentialTrigger hides the menu then opens the drawer after delay', () => {
      vi.useFakeTimers()
      const hide = vi.fn()
      const openSpy = vi.fn()
      wrapper.vm.configureCredentialRef.open = openSpy

      wrapper.vm.handleCredentialTrigger(hide)
      expect(hide).toHaveBeenCalled()
      expect(openSpy).not.toHaveBeenCalled()
      vi.advanceTimersByTime(400)
      expect(openSpy).toHaveBeenCalled()
      vi.useRealTimers()
    })

    it('passes non-mac-count to ConfigureCredential so the warning banner can render', () => {
      const w = createWrapper({
        selectedItemFullDetails: [
          { id: 1, platform: 'windows' },
          { id: 2, platform: 'mac' },
          { id: 3, platform: 'linux' },
        ],
      })
      const configureCredential = w.findComponent({ name: 'ConfigureCredential' })
      expect(configureCredential.props('nonMacCount')).toBe(2)
    })

    it('non-mac-count is 0 when every selected endpoint is macOS', () => {
      const w = createWrapper({
        selectedItemFullDetails: [
          { id: 1, platform: 'mac' },
          { id: 2, platform: 'MAC' },
        ],
      })
      const configureCredential = w.findComponent({ name: 'ConfigureCredential' })
      expect(configureCredential.props('nonMacCount')).toBe(0)
    })

    it('non-mac-count is 0 with no selectedItemFullDetails at all', () => {
      const configureCredential = wrapper.findComponent({ name: 'ConfigureCredential' })
      expect(configureCredential.props('nonMacCount')).toBe(0)
    })
  })
})
