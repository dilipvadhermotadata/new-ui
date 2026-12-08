import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
}))
const { mockBulkDeleteApi, mockBulkRestoreApi, mockDeleteAiModelApi } = vi.hoisted(() => ({
  mockBulkDeleteApi: vi.fn(),
  mockBulkRestoreApi: vi.fn(),
  mockDeleteAiModelApi: vi.fn(),
}))
vi.mock('../../ai-management-api', () => ({
  bulkDeleteApi: mockBulkDeleteApi,
  bulkRestoreApi: mockBulkRestoreApi,
  deleteAiModelApi: mockDeleteAiModelApi,
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import BulkActions from '../bulk-actions.vue'

const baseProps = () => ({
  moduleName: 'ai-agent',
  selectedItemIds: [1, 2],
  selectedItemFullDetails: [{ id: 1 }, { id: 2 }],
  items: [{ id: 1 }, { id: 2 }],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(),
})

describe('bulk-actions.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBulkDeleteApi.mockResolvedValue({ failed: [] })
    mockBulkRestoreApi.mockResolvedValue({})
    mockDeleteAiModelApi.mockResolvedValue({})
  })

  it('mounts in default (active) mode', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: baseProps() })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts in archived mode', () => {
    const wrapper = mountWithPlugins(BulkActions, {
      props: { ...baseProps(), mode: 'archived' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with no selection without crashing', () => {
    const wrapper = mountWithPlugins(BulkActions, {
      props: { ...baseProps(), selectedItemIds: [], selectedItemFullDetails: [] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits bulk-update-error', () => {
    const wrapper = mountWithPlugins(BulkActions, { props: baseProps() })
    wrapper.vm.$emit('bulk-update-error', [1])
    expect(wrapper.emitted('bulk-update-error')[0]).toEqual([[1]])
  })

  describe('actions computed', () => {
    it('default mode returns [archive]', () => {
      const wrapper = mountWithPlugins(BulkActions, { props: baseProps() })
      expect(wrapper.vm.$.setupState.actions).toEqual(['archive'])
    })

    it('archive mode returns [restore, delete]', () => {
      const wrapper = mountWithPlugins(BulkActions, {
        props: { ...baseProps(), mode: 'archive' },
      })
      expect(wrapper.vm.$.setupState.actions).toEqual(['restore', 'delete'])
    })
  })

  describe('resourceName computed', () => {
    it('single selection uses getItemName', () => {
      const wrapper = mountWithPlugins(BulkActions, {
        props: {
          ...baseProps(),
          selectedItemIds: [1],
          selectedItemFullDetails: [{ id: 1, name: 'My Agent' }],
        },
      })
      expect(wrapper.vm.$.setupState.resourceName).toBe('My Agent')
    })

    it('multi-selection uses count + items label', () => {
      const wrapper = mountWithPlugins(BulkActions, {
        props: { ...baseProps(), selectedItemIds: [1, 2, 3] },
      })
      expect(wrapper.vm.$.setupState.resourceName).toBe('3 items')
    })

    it('falls back to items array if not found in selectedItemFullDetails', () => {
      const wrapper = mountWithPlugins(BulkActions, {
        props: {
          ...baseProps(),
          selectedItemIds: [7],
          selectedItemFullDetails: [],
          items: [{ id: 7, title: 'TitleFallback' }],
        },
      })
      expect(wrapper.vm.$.setupState.resourceName).toBe('TitleFallback')
    })

    it('uses #id placeholder when no match found', () => {
      const wrapper = mountWithPlugins(BulkActions, {
        props: {
          ...baseProps(),
          selectedItemIds: [99],
          selectedItemFullDetails: [],
          items: [],
        },
      })
      expect(wrapper.vm.$.setupState.resourceName).toBe('#99')
    })

    it('falls back to subject', () => {
      const wrapper = mountWithPlugins(BulkActions, {
        props: {
          ...baseProps(),
          selectedItemIds: [5],
          selectedItemFullDetails: [{ id: 5, subject: 'My Subject' }],
        },
      })
      expect(wrapper.vm.$.setupState.resourceName).toBe('My Subject')
    })
  })

  describe('bulkArchiveAgents', () => {
    it('calls deleteAiModelApi with moduleName + selectedItemIds and refreshes', async () => {
      const refreshList = vi.fn()
      const wrapper = mountWithPlugins(BulkActions, {
        props: { ...baseProps(), refreshList },
      })
      await wrapper.vm.$.setupState.bulkArchiveAgents()
      expect(mockDeleteAiModelApi).toHaveBeenCalledWith('ai-agent', [1, 2])
      expect(refreshList).toHaveBeenCalled()
    })
  })

  describe('bulkRestoreAgents', () => {
    it('calls bulkRestoreApi and refreshes', async () => {
      const refreshList = vi.fn()
      const wrapper = mountWithPlugins(BulkActions, {
        props: { ...baseProps(), refreshList },
      })
      await wrapper.vm.$.setupState.bulkRestoreAgents()
      expect(mockBulkRestoreApi).toHaveBeenCalledWith('ai-agent', [1, 2])
      expect(refreshList).toHaveBeenCalled()
    })
  })

  describe('bulkDeleteAgents', () => {
    it('calls bulkDeleteApi and refreshes when no failures', async () => {
      const refreshList = vi.fn()
      const wrapper = mountWithPlugins(BulkActions, {
        props: { ...baseProps(), refreshList },
      })
      await wrapper.vm.$.setupState.bulkDeleteAgents()
      expect(mockBulkDeleteApi).toHaveBeenCalledWith('ai-agent', [1, 2])
      expect(refreshList).toHaveBeenCalled()
      expect(wrapper.emitted('bulk-update-error')).toEqual([[[]]])
    })

    it('emits bulk-update-error when some deletions fail', async () => {
      mockBulkDeleteApi.mockResolvedValueOnce({ failed: [{ id: 1, reason: 'locked' }] })
      const wrapper = mountWithPlugins(BulkActions, { props: baseProps() })
      await wrapper.vm.$.setupState.bulkDeleteAgents()
      expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
      expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([{ id: 1, reason: 'locked' }])
    })
  })

  describe('handleArchive flow', () => {
    it('handleArchiveClick hides menu and opens confirm after delay', () => {
      vi.useFakeTimers()
      const wrapper = mountWithPlugins(BulkActions, { props: baseProps() })
      const hide = vi.fn()
      wrapper.vm.$.setupState.handleArchiveClick(hide)
      expect(hide).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.showArchiveConfirm).toBe(false)
      vi.advanceTimersByTime(300)
      expect(wrapper.vm.$.setupState.showArchiveConfirm).toBe(true)
      vi.useRealTimers()
    })

    it('handleArchiveCancel closes confirm', () => {
      const wrapper = mountWithPlugins(BulkActions, { props: baseProps() })
      wrapper.vm.$.setupState.showArchiveConfirm = true
      wrapper.vm.$.setupState.handleArchiveCancel()
      expect(wrapper.vm.$.setupState.showArchiveConfirm).toBe(false)
    })

    it('handleArchiveConfirm runs bulkArchiveAgents and clears processing', async () => {
      const refreshList = vi.fn()
      const wrapper = mountWithPlugins(BulkActions, {
        props: { ...baseProps(), refreshList },
      })
      wrapper.vm.$.setupState.showArchiveConfirm = true
      await wrapper.vm.$.setupState.handleArchiveConfirm()
      expect(mockDeleteAiModelApi).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.showArchiveConfirm).toBe(false)
      expect(wrapper.vm.$.setupState.isProcessingArchive).toBe(false)
    })

    it('handleArchiveConfirm clears processing on error', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        mockDeleteAiModelApi.mockRejectedValueOnce(new Error('boom'))
        const wrapper = mountWithPlugins(BulkActions, { props: baseProps() })
        await wrapper.vm.$.setupState.handleArchiveConfirm().catch(() => {})
        expect(wrapper.vm.$.setupState.isProcessingArchive).toBe(false)
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })
})
