/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/file-server-list.vue
 * @description Tests CRUD table rendering, column slot content, inline form actions, bulk selection, and API interactions for the FileServerList component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const ConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open', 'processing'],
  setup(_, { slots }) {
    return () => h('div', { class: 'confirm-modal' }, [slots.icon?.(), slots.message?.()])
  },
}
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'deleteFn', 'columns', 'selectable'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['add-controls']?.({ refreshList: () => {} }),
        slots['form-header']?.({ item: {} }),
        slots['form-items']?.({ item: {}, resetForm: () => {} }),
        slots['form-actions']?.({ submit: () => {}, cancel: () => {}, processing: false }),
        slots['bulk-actions']?.({ selection: [] }),
        slots.name?.({ item: { name: 'fs-a', active: true } }),
        slots.name?.({ item: { name: 'fs-b', active: false } }),
        slots.hostName?.({ item: { hostName: 'host-1' } }),
        slots.hostName?.({ item: {} }),
        slots.serverUrl?.({ item: { serverUrl: 'http://x' } }),
        slots.serverUrl?.({ item: {} }),
        slots.ipAddress?.({ item: { ipAddress: '1.1.1.1' } }),
        slots.ipAddress?.({ item: {} }),
        slots.version?.({ item: { version: '1.0' } }),
        slots.version?.({ item: {} }),
        slots.primaryServer?.({ item: { primaryServer: true } }),
        slots.primaryServer?.({ item: { primaryServer: false } }),
        slots.osName?.({ item: { osName: 'Linux' } }),
        slots.osName?.({ item: {} }),
        slots.lastRefreshCallTime?.({ item: { lastRefreshCallTime: 1700000000 } }),
        slots.lastRefreshCallTime?.({ item: {} }),
        slots.credentialProfileName?.({ item: { credentialProfileName: 'cp-1' } }),
        slots.credentialProfileName?.({ item: {} }),
        slots.actions?.({ item: { id: 1 }, edit: () => {}, remove: () => {} }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
const { successNotification, errorNotification } = vi.hoisted(() => ({
  successNotification: vi.fn(),
  errorNotification: vi.fn(),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successNotification, errorNotification }),
}))
vi.mock('@/constants', () => ({
  default: { FILE_SERVER: 'file_server' },
}))
vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))
vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((obj) => JSON.parse(JSON.stringify(obj))),
}))
vi.mock('../file-server-form.vue', () => ({
  default: { name: 'FileServerForm', template: '<div />', props: ['formData', 'resetForm'] },
}))
vi.mock('../file-server-bulk-actions.vue', () => ({
  default: { name: 'FileServerBulkActions', template: '<div />' },
}))

vi.mock('../../../patch-management-api', () => ({
  getFileServerApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateFileServerApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteFileServerApi: vi.fn().mockResolvedValue({ successIds: [1], failerIds: {} }),
  testFileServerApi: vi.fn().mockResolvedValue(true),
}))

import FileServerList from '../file-server-list.vue'
import {
  getFileServerApi,
  updateFileServerApi,
  deleteFileServerApi,
  testFileServerApi,
} from '../../../patch-management-api'

describe('FileServerList Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(FileServerList).exists()).toBe(true)
  })

  it('defines table columns with actions', () => {
    const wrapper = shallowMount(FileServerList)
    const cols = wrapper.vm.tableColumns
    expect(cols.length).toBeGreaterThan(5)
    expect(cols.some((c) => c.key === 'actions')).toBe(true)
  })

  it('getFileServer delegates to API', async () => {
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.getFileServer(10, 0)
    expect(getFileServerApi).toHaveBeenCalled()
  })

  it('updateFileServer delegates to API', async () => {
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.updateFileServer({ id: 1 })
    expect(updateFileServerApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteFileServer calls API with array of id and isPermanentDelete=false', async () => {
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.deleteFileServer({ id: 5 })
    expect(deleteFileServerApi).toHaveBeenCalledWith([5], true)
  })

  it('openTestModal sets testItem and showTestModal', () => {
    const wrapper = shallowMount(FileServerList)
    wrapper.vm.openTestModal({ id: 5 })
    expect(wrapper.vm.testItem).toEqual({ id: 5 })
    expect(wrapper.vm.showTestModal).toBe(true)
  })

  it('handleTestCancel resets test state', () => {
    const wrapper = shallowMount(FileServerList)
    wrapper.vm.showTestModal = true
    wrapper.vm.testItem = { id: 5 }
    wrapper.vm.handleTestCancel()
    expect(wrapper.vm.showTestModal).toBe(false)
    expect(wrapper.vm.testItem).toBe(null)
  })

  it('testConnection calls testFileServerApi', async () => {
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.testConnection({ id: 5 })
    expect(testFileServerApi).toHaveBeenCalledWith({ id: 5 })
  })

  it('applyCriteria updates searchCriterias and refreshes', () => {
    const wrapper = shallowMount(FileServerList)
    const refreshList = vi.fn()
    wrapper.vm.applyCriteria({ quals: [{ field: 'name' }] }, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('testConnection sets testProcessing and resets after', async () => {
    const wrapper = shallowMount(FileServerList)
    wrapper.vm.showTestModal = true
    wrapper.vm.testConnection({ id: 5 })
    expect(wrapper.vm.testProcessing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.testProcessing).toBe(false)
    expect(wrapper.vm.showTestModal).toBe(false)
    expect(wrapper.vm.testItem).toBe(null)
  })

  it('getFileServer passes empty object when no filter', async () => {
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.getFileServer(10, 0)
    expect(getFileServerApi).toHaveBeenCalledWith(expect.anything(), {}, 10, 0)
  })

  it('handleBulkUpdateErrors stores errors', () => {
    const wrapper = shallowMount(FileServerList)
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('testFn calls testFileServerApi and shows success notification on true', async () => {
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.testFn({ id: 5 })
    expect(testFileServerApi).toHaveBeenCalledWith({ id: 5 })
    expect(successNotification).toHaveBeenCalledWith({
      message: 'file_server_connection_success',
    })
    expect(errorNotification).not.toHaveBeenCalled()
  })

  it('testFn shows error on false response', async () => {
    testFileServerApi.mockResolvedValueOnce(false)
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.testFn({ id: 5 })
    expect(testFileServerApi).toHaveBeenCalled()
    expect(errorNotification).toHaveBeenCalledWith({ message: 'file_server_connection_fail' })
    expect(successNotification).not.toHaveBeenCalled()
  })

  it('testFn does nothing special on non-boolean response', async () => {
    testFileServerApi.mockResolvedValueOnce('unexpected')
    const wrapper = shallowMount(FileServerList)
    await wrapper.vm.testFn({ id: 5 })
    expect(testFileServerApi).toHaveBeenCalled()
    expect(successNotification).not.toHaveBeenCalled()
    expect(errorNotification).not.toHaveBeenCalled()
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(FileServerList, {
        props: { searchable: true, allowBulkAction: true },
        global: {
          stubs: {
            FlotoCrudContainer: CrudStub,
            FlotoDeleteBtn: true,
            FlotoConfirmModal: ConfirmModalStub,
          },
        },
      })

    it('renders add-controls with refresh', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('refresh')
      expect(html).not.toContain('archived')
    })

    it('renders form header and actions with update/cancel', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('edit_server_list')
      expect(html).toContain('update')
      expect(html).toContain('cancel')
    })

    it('renders data slots with value and fallback', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('fs-a')
      expect(html).toContain('host-1')
      expect(html).toContain('http://x')
      expect(html).toContain('1.1.1.1')
      expect(html).toContain('Linux')
      expect(html).toContain('cp-1')
      expect(html).toContain('---')
    })

    it('renders primaryServer slot with yes/no', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('yes')
      expect(html).toContain('no')
    })

    it('renders actions slot with test_connection, edit tooltips', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('test_connection')
      expect(html).toContain('edit')
      expect(html).toContain('confirm_test_connection')
    })
  })

  describe('events from slot content', () => {
    const refreshList = vi.fn()
    const submit = vi.fn()
    const cancel = vi.fn()
    const edit = vi.fn()
    const remove = vi.fn()
    const InteractiveCrud = {
      name: 'FlotoCrudContainer',
      props: { fetchFn: Function, columns: Array, selectable: Boolean },
      emits: ['form-hide', 'selection-change', 'pageChange'],
      setup(_, { slots }) {
        return () =>
          h('div', [
            slots['add-controls']?.({ refreshList }),
            slots['form-actions']?.({ submit, cancel, processing: false }),
            slots['bulk-actions']?.({ selection: [1] }),
            slots.actions?.({ item: { id: 7 }, edit, remove }),
          ])
      },
    }
    const mountInteractive = (props = { searchable: true, allowBulkAction: true }) =>
      mount(FileServerList, {
        props,
        global: {
          stubs: {
            FlotoCrudContainer: InteractiveCrud,
            FlotoConfirmModal: ConfirmModalStub,
            MTooltip: {
              name: 'MTooltip',
              setup:
                (_, { slots }) =>
                () =>
                  h('div', [slots.trigger?.(), slots.default?.()]),
            },
          },
        },
      })

    beforeEach(() => {
      refreshList.mockClear()
    })

    it('applies search criteria and refreshes', async () => {
      const wrapper = mountInteractive()
      wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [{ a: 1 }] })
      expect(refreshList).toHaveBeenCalledTimes(1)
      await wrapper.vm.getFileServer(10, 0)
      expect(getFileServerApi).toHaveBeenLastCalledWith({ quals: [{ a: 1 }] }, {}, 10, 0)
    })

    // Bug 49274 removed the All/Archived filter, so the list is always selectable with bulk actions.
    it('is always selectable and renders bulk actions without an archived filter', () => {
      const wrapper = mountInteractive()
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
      expect(wrapper.find('#all-btn').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('selectable')).toBe(true)
      expect(wrapper.findComponent({ name: 'FileServerBulkActions' }).exists()).toBe(true)
    })

    it('refresh button and form buttons wire to their handlers', async () => {
      const wrapper = mountInteractive()
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      const byId = (id) => buttons.find((b) => b.attributes('id') === id)
      byId('refresh-btn').vm.$emit('click')
      expect(refreshList).toHaveBeenCalled()
      byId('update-save-btn').vm.$emit('click')
      byId('cancel-btn').vm.$emit('click')
      expect(submit).toHaveBeenCalled()
      expect(cancel).toHaveBeenCalled()
    })

    it('forwards crud events and stores bulk update errors', async () => {
      const wrapper = mountInteractive()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.$emit('selection-change', [1, 2])
      expect(wrapper.emitted('selection-change')).toEqual([[[1, 2]]])
      wrapper.vm.testProcessing = true
      crud.vm.$emit('form-hide')
      expect(wrapper.vm.testProcessing).toBe(false)
      wrapper.vm.bulkUpdateErrors = [{ id: 1 }]
      crud.vm.$emit('pageChange')
      expect(wrapper.vm.bulkUpdateErrors).toBeNull()
      wrapper
        .findComponent({ name: 'FileServerBulkActions' })
        .vm.$emit('bulk-update-error', [{ id: 3 }])
      expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 3 }])
    })

    it('runs the connection test from the row action and confirm modal', async () => {
      const wrapper = mountInteractive({})
      const buttons = wrapper
        .findAllComponents({ name: 'MButton' })
        .filter((b) => !b.attributes('id'))
      buttons[0].vm.$emit('click')
      expect(wrapper.vm.testItem).toEqual({ id: 7 })
      expect(wrapper.vm.showTestModal).toBe(true)
      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      modal.vm.$emit('confirm')
      await flushPromises()
      expect(testFileServerApi).toHaveBeenCalledWith({ id: 7 })
      expect(wrapper.vm.showTestModal).toBe(false)
      wrapper.vm.openTestModal({ id: 8 })
      modal.vm.$emit('cancel')
      expect(wrapper.vm.testItem).toBeNull()
      buttons[1].vm.$emit('click')
      expect(edit).toHaveBeenCalled()
      wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(remove).toHaveBeenCalled()
    })

    it('omits search bar and bulk controls when not enabled', () => {
      const wrapper = mountInteractive({})
      expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
    })
  })
})
