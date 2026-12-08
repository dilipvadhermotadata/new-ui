import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

const fetchAssetStatus = vi.fn()
const fetchCmdbStatus = vi.fn()
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    fetchAssetStatus,
    fetchCmdbStatus,
  }),
}))

vi.mock('../../status-mapping-api', () => ({
  getAssetCiStatusMappingApi: vi.fn(),
  createAssetCiStatusMappingApi: vi.fn(),
  updateAssetCiStatusMappingApi: vi.fn(),
  removeAssetCiStatusMappingApi: vi.fn(),
}))

// Capture submitFn / deleteFn passed down to StatusMappingRow so we can
// invoke them and verify handleSubmit / handleDelete behavior.
const capturedRowProps = { submitFn: null, deleteFn: null }

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItem',
    props: ['modelValue', 'addBtnText'],
    emits: ['update:modelValue'],
    setup(_, { slots }) {
      return () =>
        h(
          'div',
          { class: 'stub-MultipleFormItem' },
          slots.default?.({
            item: { id: undefined },
            remove: () => {},
            add: () => {},
            isFirstItem: true,
            isLastItem: true,
            update: () => {},
          })
        )
    },
  },
}))

vi.mock('../status-mapping-row.vue', () => ({
  default: {
    name: 'StatusMappingRow',
    props: ['submitFn', 'deleteFn', 'item', 'add', 'update', 'remove', 'type', 'moduleName'],
    setup(props) {
      capturedRowProps.submitFn = props.submitFn
      capturedRowProps.deleteFn = props.deleteFn
      return () => h('div', { class: 'stub-StatusMappingRow' })
    },
  },
}))

import {
  getAssetCiStatusMappingApi,
  createAssetCiStatusMappingApi,
  updateAssetCiStatusMappingApi,
  removeAssetCiStatusMappingApi,
} from '../../status-mapping-api'
import Drawer from '../asset-ci-status-mapping-drawer.vue'

function mountDrawer({ moduleName = 'asset' } = {}) {
  return mount(Drawer, {
    props: { moduleName },
    global: {
      stubs: {
        FlotoAnchorLink: {
          emits: ['click'],
          template: '<a class="anchor-link" @click="$emit(\'click\')"><slot /></a>',
        },
        FlotoDrawer: {
          name: 'FlotoDrawer',
          props: ['open', 'scrolledContent'],
          emits: ['hide'],
          template:
            '<div class="floto-drawer" :data-open="open"><slot name="title" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
        },
        FlotoContentLoader: {
          props: ['loading'],
          template: '<div class="content-loader" :data-loading="loading"><slot /></div>',
        },
        FlotoScrollView: { template: '<div><slot /></div>' },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          props: ['modelValue', 'rules', 'validationLabel'],
          emits: ['update:modelValue'],
          template: '<div class="form-item"><slot /></div>',
        },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MButton: {
          template: '<button class="m-btn" @click="$emit(\'click\')"><slot /></button>',
        },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MIcon: { template: '<i></i>' },
      },
    },
  })
}

describe('asset-ci-status-mapping-drawer.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAssetCiStatusMappingApi.mockResolvedValue({ items: [], total: 0 })
  })

  describe('title computation', () => {
    it('returns asset_ci_status_mapping for moduleName=asset', () => {
      const wrapper = mountDrawer({ moduleName: 'asset' })
      expect(wrapper.text()).toContain('asset_ci_status_mapping')
      expect(wrapper.text()).not.toContain('ci_asset_status_mapping')
    })

    it('returns ci_asset_status_mapping for non-asset modules', () => {
      const wrapper = mountDrawer({ moduleName: 'cmdb' })
      expect(wrapper.text()).toContain('ci_asset_status_mapping')
    })
  })

  describe('handleShowDrawer', () => {
    it('fetches asset + cmdb statuses and the mapping list, then opens the drawer', async () => {
      getAssetCiStatusMappingApi.mockResolvedValueOnce({
        items: [{ id: 1, assetStatusId: 11, ciStatusId: 21 }],
        total: 1,
      })
      const wrapper = mountDrawer({ moduleName: 'asset' })
      await wrapper.find('.anchor-link').trigger('click')
      // Wait for promise chain
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      expect(fetchAssetStatus).toHaveBeenCalledTimes(1)
      expect(fetchCmdbStatus).toHaveBeenCalledTimes(1)
      expect(getAssetCiStatusMappingApi).toHaveBeenCalledWith('asset')
      expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    })
  })

  describe('handleSubmit (passed down to row submitFn)', () => {
    it('calls update API when payload has an id', async () => {
      const wrapper = mountDrawer({ moduleName: 'asset' })
      await wrapper.find('.anchor-link').trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      updateAssetCiStatusMappingApi.mockResolvedValueOnce({})
      await capturedRowProps.submitFn({ id: 5, assetStatusId: 1, ciStatusId: 2 })

      expect(updateAssetCiStatusMappingApi).toHaveBeenCalledWith('asset', {
        id: 5,
        assetStatusId: 1,
        ciStatusId: 2,
      })
      expect(createAssetCiStatusMappingApi).not.toHaveBeenCalled()
    })

    it('calls create API and re-fetches mappings when payload has no id', async () => {
      const wrapper = mountDrawer({ moduleName: 'asset' })
      await wrapper.find('.anchor-link').trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      createAssetCiStatusMappingApi.mockResolvedValueOnce({})
      getAssetCiStatusMappingApi.mockClear()
      getAssetCiStatusMappingApi.mockResolvedValueOnce({ items: [], total: 0 })

      await capturedRowProps.submitFn({ assetStatusId: 1, ciStatusId: 2 })
      // Wait for the chained refetch
      await new Promise((r) => setTimeout(r, 0))

      expect(createAssetCiStatusMappingApi).toHaveBeenCalledWith('asset', {
        assetStatusId: 1,
        ciStatusId: 2,
      })
      expect(getAssetCiStatusMappingApi).toHaveBeenCalledWith('asset')
    })
  })

  describe('handleDelete (passed down to row deleteFn)', () => {
    it('calls remove API with the item', async () => {
      const wrapper = mountDrawer({ moduleName: 'asset' })
      await wrapper.find('.anchor-link').trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      removeAssetCiStatusMappingApi.mockResolvedValueOnce({})
      await capturedRowProps.deleteFn({ id: 9 })

      expect(removeAssetCiStatusMappingApi).toHaveBeenCalledWith({ id: 9 })
    })
  })

  describe('drawer hide flow', () => {
    it('closes the drawer when FlotoDrawer emits hide', async () => {
      const wrapper = mountDrawer({ moduleName: 'asset' })
      await wrapper.find('.anchor-link').trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
      expect(drawer.props('open')).toBe(true)

      await drawer.vm.$emit('hide')
      await wrapper.vm.$nextTick()
      expect(drawer.props('open')).toBe(false)
    })

    it('clicking the Done button hides the drawer', async () => {
      const wrapper = mountDrawer({ moduleName: 'asset' })
      await wrapper.find('.anchor-link').trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      // The Done button is the only m-btn with text "done"
      const buttons = wrapper.findAll('.m-btn')
      const done = buttons.find((b) => b.text().includes('done'))
      expect(done).toBeTruthy()
      await done.trigger('click')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
    })
  })
  describe('v-model bindings', () => {
    it('MultipleFormItem: update:modelValue writes statusMappings', async () => {
      const wrapper = mountDrawer()
      const rows = [{ id: 1, assetStatusId: 4, ciStatusId: 5 }]
      await wrapper.findComponent({ name: 'MultipleFormItem' }).vm.$emit('update:modelValue', rows)
      expect(wrapper.vm.$.setupState.statusMappings).toEqual(rows)
    })

    it('MultipleFormItem receives statusMappings back as its bound value', async () => {
      const wrapper = mountDrawer()
      const rows = [{ id: 2 }]
      await wrapper.findComponent({ name: 'MultipleFormItem' }).vm.$emit('update:modelValue', rows)
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'MultipleFormItem' }).props('modelValue')).toEqual(rows)
    })

    it('wrapping FlotoFormItem: update:modelValue writes the same statusMappings field', async () => {
      const wrapper = mountDrawer()
      const rows = [{ id: 3 }]
      await wrapper.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', rows)
      expect(wrapper.vm.$.setupState.statusMappings).toEqual(rows)
    })
  })
})
