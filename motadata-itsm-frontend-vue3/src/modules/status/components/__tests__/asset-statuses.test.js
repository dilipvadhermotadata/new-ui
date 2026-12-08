import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, h } from 'vue'

vi.mock('@/state/status/api', () => ({
  getStatusesApi: vi.fn(),
}))
vi.mock('../../status-api', () => ({
  removeStatusApi: vi.fn(),
  updateStatusesApi: vi.fn(),
  updateStatusApi: vi.fn(),
  createStatusApi: vi.fn(),
}))

const availableModulesRef = ref(['asset', 'cmdb'])
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: availableModulesRef,
  }),
}))

import { getStatusesApi } from '@/state/status/api'
import {
  removeStatusApi,
  updateStatusesApi,
  updateStatusApi,
  createStatusApi,
} from '../../status-api'
import AssetStatuses from '../asset-statuses.vue'

function makeCrudStub() {
  return {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'updateFn', 'deleteFn', 'createFn'],
    methods: {
      refresh: vi.fn(),
    },
    setup(_, { slots }) {
      return () =>
        h('div', { class: 'crud-stub' }, [
          slots.form?.({ submit: vi.fn() }),
          slots['list-items']?.({
            items: [],
            update: vi.fn(),
            remove: vi.fn(),
            replaceAllItems: vi.fn(),
          }),
        ])
    },
  }
}

function mountAssetStatuses({ moduleName = 'asset' } = {}) {
  return mount(AssetStatuses, {
    props: { moduleName },
    global: {
      stubs: {
        FlotoCrudContainer: makeCrudStub(),
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        SortableList: {
          name: 'SortableList',
          props: ['modelValue', 'disabled'],
          emits: ['update'],
          template: '<div class="stub-SortableList" />',
        },
        SortableListItem: { template: '<div><slot /></div>' },
        StatusItem: { template: '<div class="stub-StatusItem" />' },
        StatusForm: {
          name: 'StatusForm',
          props: ['moduleName'],
          template: '<div class="stub-StatusForm" />',
        },
        AssetCIStatusMappingDrawer: {
          name: 'AssetCIStatusMappingDrawer',
          props: ['moduleName'],
          template: '<div class="stub-AssetCIStatusMappingDrawer" />',
        },
      },
    },
  })
}

describe('asset-statuses.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['asset', 'cmdb']
  })

  describe('mapping drawer visibility', () => {
    it('renders when both asset and cmdb modules are licensed', () => {
      const wrapper = mountAssetStatuses()
      expect(wrapper.find('.stub-AssetCIStatusMappingDrawer').exists()).toBe(true)
    })

    it('hides the drawer when asset is missing from license', () => {
      availableModulesRef.value = ['cmdb']
      const wrapper = mountAssetStatuses()
      expect(wrapper.find('.stub-AssetCIStatusMappingDrawer').exists()).toBe(false)
    })

    it('hides the drawer when cmdb is missing from license', () => {
      availableModulesRef.value = ['asset']
      const wrapper = mountAssetStatuses()
      expect(wrapper.find('.stub-AssetCIStatusMappingDrawer').exists()).toBe(false)
    })
  })

  describe('fetchFn', () => {
    it('returns getStatusesApi result wrapped as items', async () => {
      getStatusesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const wrapper = mountAssetStatuses({ moduleName: 'asset' })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      const result = await fetchFn()
      expect(getStatusesApi).toHaveBeenCalledWith('asset')
      expect(result.items).toHaveLength(2)
    })
  })

  describe('createFn / updateFn / removeFn', () => {
    it('createFn forwards moduleName to createStatusApi', async () => {
      createStatusApi.mockResolvedValueOnce({})
      const wrapper = mountAssetStatuses({ moduleName: 'cmdb' })
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')({ name: 'X' })
      expect(createStatusApi).toHaveBeenCalledWith('cmdb', { name: 'X' })
    })

    it('updateFn returns API result for non-default response', async () => {
      updateStatusApi.mockResolvedValueOnce({ id: 1, default: false })
      const wrapper = mountAssetStatuses()
      const result = await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('updateFn')({ id: 1 })
      expect(result).toEqual({ id: 1, default: false })
    })

    it('updateFn calls refresh when API response has default:true', async () => {
      updateStatusApi.mockResolvedValueOnce({ id: 1, default: true })
      const wrapper = mountAssetStatuses()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.refresh = vi.fn()
      await crud.props('updateFn')({ id: 1 })
      expect(crud.vm.refresh).toHaveBeenCalled()
    })

    it('removeFn forwards moduleName to removeStatusApi', async () => {
      removeStatusApi.mockResolvedValueOnce({})
      const wrapper = mountAssetStatuses({ moduleName: 'asset' })
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')({ id: 9 })
      expect(removeStatusApi).toHaveBeenCalledWith('asset', { id: 9 })
    })
  })

  describe('handleBulkUpdate', () => {
    it('rolls back via replaceAllItems(oldData) when updateStatusesApi rejects', async () => {
      updateStatusesApi.mockRejectedValueOnce(new Error('fail'))
      const replaceAllItems = vi.fn()
      const wrapper = mount(AssetStatuses, {
        props: { moduleName: 'asset' },
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              setup(_, { slots }) {
                return () =>
                  h('div', [
                    slots['list-items']?.({
                      items: [],
                      update: vi.fn(),
                      remove: vi.fn(),
                      replaceAllItems,
                    }),
                  ])
              },
            },
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            SortableList: {
              name: 'SortableList',
              props: ['modelValue'],
              emits: ['update'],
              template: '<div class="stub-SortableList" />',
            },
            SortableListItem: { template: '<div />' },
            StatusItem: { template: '<div />' },
            StatusForm: { template: '<div />' },
            AssetCIStatusMappingDrawer: { template: '<div />' },
          },
        },
      })

      const sortable = wrapper.findComponent({ name: 'SortableList' })
      sortable.vm.$emit('update', {
        items: [{ id: 9 }],
        updatedItems: [{ id: 9 }],
        oldData: [{ id: 0 }],
      })
      await new Promise((r) => setTimeout(r, 0))
      // First call updates with new items, second rolls back to oldData.
      expect(replaceAllItems).toHaveBeenNthCalledWith(1, [{ id: 9 }])
      expect(replaceAllItems).toHaveBeenNthCalledWith(2, [{ id: 0 }])
    })
  })
})
