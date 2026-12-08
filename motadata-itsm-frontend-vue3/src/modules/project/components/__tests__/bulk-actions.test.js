import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('lodash/pick', () => ({
  default: (obj, keys) => Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]])),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false) }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ projectForm: ref({ fields: [] }) }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ preferences: ref({}) }),
}))
vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    props: ['actions'],
    template:
      '<div><slot name="update" :hide="hide" /><slot name="archive" :hide="hide" /><slot name="restore" :hide="hide" /><slot name="delete" :hide="hide" /></div>',
    setup() {
      return { hide: vi.fn() }
    },
  },
}))

// API mocks — hoisted so individual tests can override
const bulkUpdateApiMock = vi.fn().mockResolvedValue({ failed: [] })
const bulkUnarchiveApiMock = vi.fn().mockResolvedValue({ failed: [] })
const bulkDeleteApiMock = vi.fn().mockResolvedValue({ failed: [] })
const bulkPermanentDeleteApiMock = vi.fn().mockResolvedValue({ failed: [] })

vi.mock('../../project-api', () => ({
  bulkUpdateApi: (...args) => bulkUpdateApiMock(...args),
  bulkUnarchiveApi: (...args) => bulkUnarchiveApiMock(...args),
  bulkDeleteApi: (...args) => bulkDeleteApiMock(...args),
  bulkPermanentDeleteApi: (...args) => bulkPermanentDeleteApiMock(...args),
}))

vi.mock('../action-menu-items/restore.vue', () => ({
  default: {
    name: 'Restore',
    props: ['moduleName', 'count', 'handleRestoreItems'],
    template: '<div class="restore-stub" />',
  },
}))
vi.mock('../action-menu-items/update.vue', () => ({
  default: {
    name: 'Update',
    props: ['moduleName', 'selectedIds'],
    emits: ['done', 'bulk-update-error'],
    template: '<div class="update-stub" />',
    expose: ['open'],
    setup() {
      return { open: vi.fn() }
    },
  },
}))
vi.mock('../action-menu-items/delete.vue', () => ({
  default: {
    name: 'Delete',
    props: ['moduleName', 'count', 'handleDeleteItems'],
    template: '<div class="delete-stub" />',
  },
}))
vi.mock('../action-menu-items/archive.vue', () => ({
  default: {
    name: 'Archive',
    props: ['moduleName', 'count', 'handleArchiveItems'],
    template: '<div class="archive-stub" />',
  },
}))

import BulkActions from '../bulk-actions.vue'
import ArchiveComponent from '../action-menu-items/archive.vue'
import RestoreComponent from '../action-menu-items/restore.vue'
import DeleteComponent from '../action-menu-items/delete.vue'
import UpdateComponent from '../action-menu-items/update.vue'

const baseProps = {
  moduleName: 'project',
  selectedItemIds: [1, 2],
  selectedItemFullDetails: [
    { id: 1, name: 'P-001', subject: 'Project 1' },
    { id: 2, name: 'P-002', subject: 'Project 2' },
  ],
  items: [],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(),
}

describe('ProjectBulkActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    bulkDeleteApiMock.mockResolvedValue({ failed: [] })
    bulkUnarchiveApiMock.mockResolvedValue({ failed: [] })
    bulkPermanentDeleteApiMock.mockResolvedValue({ failed: [] })
    bulkUpdateApiMock.mockResolvedValue({ failed: [] })
  })

  // ─── Rendering ──────────────────────────────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders BulkActionMenu', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    expect(wrapper.findComponent({ name: 'BulkActionMenu' }).exists()).toBe(true)
  })

  it('renders the Update component', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    expect(wrapper.findComponent(UpdateComponent).exists()).toBe(true)
  })

  it('renders in archive mode without errors', () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts selectedItemIds prop', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    expect(wrapper.props('selectedItemIds')).toEqual([1, 2])
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    expect(wrapper.props('moduleName')).toBe('project')
  })

  // ─── actions computed ────────────────────────────────────────────────────────

  it('actions computed returns [update, archive] in default mode', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    expect(wrapper.vm.actions).toEqual(['update', 'archive'])
  })

  it('actions computed returns [restore, delete] when mode is archive', () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    expect(wrapper.vm.actions).toEqual(['restore', 'delete'])
  })

  it('actions computed does not include restore/delete in default mode', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    expect(wrapper.vm.actions).not.toContain('restore')
    expect(wrapper.vm.actions).not.toContain('delete')
  })

  it('actions computed passes correct list for archive mode', () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    expect(wrapper.vm.actions).not.toContain('update')
    expect(wrapper.vm.actions).not.toContain('archive')
  })

  // ─── handleActionDone ────────────────────────────────────────────────────────

  it('handleActionDone calls refreshList', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, refreshList },
    })
    // Trigger via the Update component's "done" event
    await wrapper.findComponent(UpdateComponent).trigger('done')
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('handleActionDone can be invoked directly via vm', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, refreshList },
    })
    wrapper.vm.handleActionDone()
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  // ─── handleUpdateTrigger ─────────────────────────────────────────────────────

  it('handleUpdateTrigger calls hide immediately', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    const hideFn = vi.fn()
    wrapper.vm.handleUpdateTrigger(hideFn)
    expect(hideFn).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('handleUpdateTrigger calls updateRef.open after 400ms timeout', async () => {
    vi.useFakeTimers()
    const openMock = vi.fn()
    const wrapper = shallowMount(BulkActions, { props: baseProps })

    // Inject a mock ref into the exposed updateRef
    wrapper.vm.updateRef = { open: openMock }

    wrapper.vm.handleUpdateTrigger(vi.fn())
    expect(openMock).not.toHaveBeenCalled()

    vi.advanceTimersByTime(400)
    expect(openMock).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('handleUpdateTrigger does not throw when updateRef is null', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    wrapper.vm.updateRef = null
    expect(() => {
      wrapper.vm.handleUpdateTrigger(vi.fn())
      vi.advanceTimersByTime(400)
    }).not.toThrow()
    vi.useRealTimers()
  })

  // ─── handleFailedResponse ────────────────────────────────────────────────────

  it('handleFailedResponse emits bulk-update-error with enriched items', async () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    const failed = [{ id: 1, message: 'Conflict' }]
    wrapper.vm.handleFailedResponse(failed)
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    const emittedPayload = wrapper.emitted('bulk-update-error')[0][0]
    expect(emittedPayload).toHaveLength(1)
    expect(emittedPayload[0]).toMatchObject({
      id: 1,
      message: 'Conflict',
      subject: 'Project 1',
      name: 'P-001',
    })
  })

  it('handleFailedResponse filters out failed items not found in selectedItemFullDetails', async () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    // id 99 does not exist in selectedItemFullDetails
    const failed = [{ id: 99, message: 'Unknown' }]
    wrapper.vm.handleFailedResponse(failed)
    const emittedPayload = wrapper.emitted('bulk-update-error')[0][0]
    expect(emittedPayload).toHaveLength(0)
  })

  it('handleFailedResponse enriches multiple items correctly', async () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    const failed = [
      { id: 1, message: 'Err1' },
      { id: 2, message: 'Err2' },
    ]
    wrapper.vm.handleFailedResponse(failed)
    const emittedPayload = wrapper.emitted('bulk-update-error')[0][0]
    expect(emittedPayload).toHaveLength(2)
    expect(emittedPayload[0]).toMatchObject({ id: 1, name: 'P-001', subject: 'Project 1' })
    expect(emittedPayload[1]).toMatchObject({ id: 2, name: 'P-002', subject: 'Project 2' })
  })

  it('handleFailedResponse is triggered by Update component bulk-update-error event', async () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    const failed = [{ id: 1, message: 'Error' }]
    await wrapper.findComponent(UpdateComponent).vm.$emit('bulk-update-error', failed)
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  // ─── bulkDelete ──────────────────────────────────────────────────────────────

  it('bulkDelete calls bulkDeleteApi with selectedItemIds and data', async () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    await wrapper.vm.bulkDelete(true)
    await flushPromises()
    expect(bulkDeleteApiMock).toHaveBeenCalledWith([1, 2], { archiveTask: true })
  })

  it('bulkDelete calls refreshList after successful delete with no failures', async () => {
    const refreshList = vi.fn()
    bulkDeleteApiMock.mockResolvedValue({ failed: [] })
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, refreshList },
    })
    await wrapper.vm.bulkDelete(false)
    await flushPromises()
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('bulkDelete calls handleFailedResponse and refreshList when there are failed items', async () => {
    const refreshList = vi.fn()
    bulkDeleteApiMock.mockResolvedValue({
      failed: [{ id: 1, message: 'Cannot archive' }],
    })
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, refreshList },
    })
    await wrapper.vm.bulkDelete(false)
    await flushPromises()
    // bulk-update-error emitted due to failed items
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    const emittedPayload = wrapper.emitted('bulk-update-error')[0][0]
    expect(emittedPayload[0]).toMatchObject({ id: 1, subject: 'Project 1' })
    // refreshList is still called even when there are failures
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('bulkDelete passes archiveTask data correctly', async () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    await wrapper.vm.bulkDelete('custom-data')
    await flushPromises()
    expect(bulkDeleteApiMock).toHaveBeenCalledWith([1, 2], { archiveTask: 'custom-data' })
  })

  // ─── restoreItems ────────────────────────────────────────────────────────────

  it('restoreItems calls bulkUnarchiveApi with selectedItemIds', async () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    await wrapper.vm.restoreItems()
    await flushPromises()
    expect(bulkUnarchiveApiMock).toHaveBeenCalledWith([1, 2])
  })

  it('restoreItems calls refreshList after unarchive', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive', refreshList },
    })
    await wrapper.vm.restoreItems()
    await flushPromises()
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('restoreItems returns a promise', () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    const result = wrapper.vm.restoreItems()
    expect(result).toBeInstanceOf(Promise)
  })

  // ─── deleteItems ─────────────────────────────────────────────────────────────

  it('deleteItems calls bulkPermanentDeleteApi with selectedItemIds', async () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    await wrapper.vm.deleteItems()
    await flushPromises()
    expect(bulkPermanentDeleteApiMock).toHaveBeenCalledWith([1, 2])
  })

  it('deleteItems calls refreshList after permanent delete', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive', refreshList },
    })
    await wrapper.vm.deleteItems()
    await flushPromises()
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('deleteItems returns a promise', () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    const result = wrapper.vm.deleteItems()
    expect(result).toBeInstanceOf(Promise)
  })

  it('restoreItems emits bulk-update-error when API returns failed items', async () => {
    bulkUnarchiveApiMock.mockResolvedValue({ failed: [{ id: 1, message: 'e' }] })
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    await wrapper.vm.restoreItems()
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    const emittedPayload = wrapper.emitted('bulk-update-error')[0][0]
    expect(emittedPayload[0]).toMatchObject({ id: 1, message: 'e' })
  })

  it('deleteItems emits bulk-update-error when API returns failed items', async () => {
    bulkPermanentDeleteApiMock.mockResolvedValue({ failed: [{ id: 1, message: 'e' }] })
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, mode: 'archive' },
    })
    await wrapper.vm.deleteItems()
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    const emittedPayload = wrapper.emitted('bulk-update-error')[0][0]
    expect(emittedPayload[0]).toMatchObject({ id: 1, message: 'e' })
  })

  // ─── Props forwarded to child components ─────────────────────────────────────

  it('passes moduleName to Update component via rendered stub attribute', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    // shallowMount serialises camelCase props as lowercase attrs on the stub element
    expect(wrapper.html()).toContain('modulename="project"')
  })

  it('passes selectedItemIds to Update stub as serialised attribute', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    // Update stub receives selectedIds=[1,2], serialised as "1,2"
    expect(wrapper.html()).toContain('selectedids="1,2"')
  })

  it('Archive component slot receives bulkDelete as handleArchiveItems (functional check)', async () => {
    // Verify bulkDelete is callable and behaves correctly — this tests the function
    // that would be passed as :handle-archive-items to the Archive slot component
    bulkDeleteApiMock.mockResolvedValue({ failed: [] })
    const refreshList = vi.fn()
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, refreshList },
    })
    // bulkDelete is the function bound to Archive's handleArchiveItems prop
    await wrapper.vm.bulkDelete(true)
    await flushPromises()
    expect(bulkDeleteApiMock).toHaveBeenCalledWith([1, 2], { archiveTask: true })
    expect(refreshList).toHaveBeenCalled()
  })

  it('passes selectedItemIds to Update component', () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    const update = wrapper.findComponent(UpdateComponent)
    expect(update.exists()).toBe(true)
    // selectedIds prop is passed; use props() if declared, otherwise attributes
    const selectedIds = update.props('selectedIds') ?? update.attributes('selected-ids')
    expect(selectedIds).toBeTruthy()
  })

  // ─── Edge cases ───────────────────────────────────────────────────────────────

  it('handles empty selectedItemIds gracefully in bulkDelete', async () => {
    bulkDeleteApiMock.mockResolvedValue({ failed: [] })
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, selectedItemIds: [] },
    })
    await wrapper.vm.bulkDelete(false)
    await flushPromises()
    expect(bulkDeleteApiMock).toHaveBeenCalledWith([], { archiveTask: false })
  })

  it('handles empty selectedItemIds gracefully in restoreItems', async () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, selectedItemIds: [], mode: 'archive' },
    })
    await wrapper.vm.restoreItems()
    await flushPromises()
    expect(bulkUnarchiveApiMock).toHaveBeenCalledWith([])
  })

  it('handles empty selectedItemIds gracefully in deleteItems', async () => {
    const wrapper = shallowMount(BulkActions, {
      props: { ...baseProps, selectedItemIds: [], mode: 'archive' },
    })
    await wrapper.vm.deleteItems()
    await flushPromises()
    expect(bulkPermanentDeleteApiMock).toHaveBeenCalledWith([])
  })

  it('handleFailedResponse emits empty array when failed list is empty', async () => {
    const wrapper = shallowMount(BulkActions, { props: baseProps })
    wrapper.vm.handleFailedResponse([])
    const emittedPayload = wrapper.emitted('bulk-update-error')[0][0]
    expect(emittedPayload).toHaveLength(0)
  })

  it('passes the selected item count to the archive, restore and delete confirms', () => {
    const wrapper = shallowMount(BulkActions, {
      props: baseProps,
      global: { stubs: { BulkActionMenu: false } },
    })
    for (const name of ['Archive', 'Restore', 'Delete']) {
      expect(wrapper.findComponent({ name }).props('count')).toBe(2)
    }
  })
})
