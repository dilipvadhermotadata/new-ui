import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../api/scim-provisioing-api.js', () => ({
  getScimProvisioningApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'SCIM1' }], total: 1 })
  ),
  deleteScimProvisioningApi: vi.fn(() => Promise.resolve({})),
  createScimProvisioningApi: vi.fn(() => Promise.resolve({ id: 2, name: 'New SCIM' })),
  updateScimProvisioningApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Updated' })),
  toggleScimProvisioing: vi.fn(() => Promise.resolve({})),
  getScimSupporrtedDataApi: vi.fn(() =>
    Promise.resolve({
      userAttributes: { mappingOptions: ['opt1'], supportedData: ['data1'] },
      groupAttributes: { mappingOptions: ['opt2'], supportedData: ['data2'] },
    })
  ),
}))

vi.mock('../../components/scim-provisioning-form.vue', () => ({
  default: { name: 'ScimProvisioningForm', template: '<div />' },
}))

import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { slotStubs } from '../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import ScimProvisioningList from '../scim-provisioning-list.vue'
import {
  getScimProvisioningApi,
  deleteScimProvisioningApi,
  createScimProvisioningApi,
  updateScimProvisioningApi,
  toggleScimProvisioing,
  getScimSupporrtedDataApi,
} from '../../api/scim-provisioing-api.js'

const stubs = {
  AdminPage: true,
  FlotoCrudContainer: true,
  MRow: true,
  MCol: true,
  MInput: true,
  MIcon: true,
  MButton: true,
  MTooltip: true,
  MSwitch: true,
  FlotoAnchorLink: true,
  FlotoDeleteBtn: true,
  ScimProvisioningForm: true,
}

function mountComponent() {
  return shallowMount(ScimProvisioningList, { global: { stubs } })
}

describe('ScimProvisioningList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountComponent()
      expect(wrapper.exists()).toBe(true)
    })

    it('component name is ScimProvisioningList', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.$options.name).toBe('ScimProvisioningList')
    })
  })

  describe('tableColumns', () => {
    it('has expected column keys', () => {
      const wrapper = mountComponent()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toContain('name')
      expect(keys).toContain('description')
      expect(keys).toContain('enabled')
      expect(keys).toContain('actions')
    })

    it('has 4 columns total', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.tableColumns).toHaveLength(4)
    })

    it('name column has width 350px', () => {
      const wrapper = mountComponent()
      const nameCol = wrapper.vm.tableColumns.find((c) => c.key === 'name')
      expect(nameCol.width).toBe('350px')
    })

    it('enabled column has width 120px', () => {
      const wrapper = mountComponent()
      const enabledCol = wrapper.vm.tableColumns.find((c) => c.key === 'enabled')
      expect(enabledCol.width).toBe('120px')
    })

    it('actions column has width 120px', () => {
      const wrapper = mountComponent()
      const actionsCol = wrapper.vm.tableColumns.find((c) => c.key === 'actions')
      expect(actionsCol.width).toBe('120px')
    })
  })

  describe('initial state', () => {
    it('searchTerm starts as empty string', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.searchTerm).toBe('')
    })

    it('defaultItem has user, group, and enabled fields', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.defaultItem).toEqual({ user: {}, group: {}, enabled: true })
    })

    it('defaultItem has enabled set to true', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.defaultItem.enabled).toBe(true)
    })

    it('supportedData starts with empty arrays', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.supportedData.userMappingOptions).toEqual([])
      expect(wrapper.vm.supportedData.groupMappingOptions).toEqual([])
    })
  })

  describe('on mount — getScimSupporrtedDataApi', () => {
    it('calls getScimSupporrtedDataApi on setup', () => {
      mountComponent()
      expect(getScimSupporrtedDataApi).toHaveBeenCalledTimes(1)
    })

    it('populates supportedData after mount', async () => {
      const wrapper = mountComponent()
      await nextTick()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.supportedData.userMappingOptions).toEqual(['opt1'])
      expect(wrapper.vm.supportedData.groupMappingOptions).toEqual(['opt2'])
    })

    it('populates userAttributes after mount', async () => {
      const wrapper = mountComponent()
      await nextTick()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.supportedData.userAttributes).toEqual(['data1'])
    })

    it('populates groupAttributes after mount', async () => {
      const wrapper = mountComponent()
      await nextTick()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.supportedData.groupAttributes).toEqual(['data2'])
    })
  })

  describe('getScimProvisioningList', () => {
    it('calls getScimProvisioningApi with empty name when searchTerm is empty', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getScimProvisioningList(10, 0)
      expect(getScimProvisioningApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
    })

    it('calls getScimProvisioningApi with current searchTerm', async () => {
      const wrapper = mountComponent()
      wrapper.vm.searchTerm = 'mySearch'
      await wrapper.vm.getScimProvisioningList(10, 0)
      expect(getScimProvisioningApi).toHaveBeenCalledWith({ name: 'mySearch' }, 10, 0)
    })

    it('passes correct limit and offset to API', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getScimProvisioningList(20, 40)
      expect(getScimProvisioningApi).toHaveBeenCalledWith({ name: '' }, 20, 40)
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.getScimProvisioningList(10, 0)
      expect(result).toEqual({ items: [{ id: 1, name: 'SCIM1' }], total: 1 })
    })
  })

  describe('createScimProvisioning', () => {
    it('calls createScimProvisioningApi with provided data', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.createScimProvisioning({ name: 'Test' })
      expect(createScimProvisioningApi).toHaveBeenCalledWith({ name: 'Test' })
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.createScimProvisioning({ name: 'New SCIM' })
      expect(result).toEqual({ id: 2, name: 'New SCIM' })
    })

    it('calls createScimProvisioningApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.createScimProvisioning({ name: 'X' })
      expect(createScimProvisioningApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('updateScimProvisioing', () => {
    it('calls updateScimProvisioningApi with provided data', async () => {
      const wrapper = mountComponent()
      const data = { id: 1, name: 'Updated SCIM' }
      await wrapper.vm.updateScimProvisioing(data)
      expect(updateScimProvisioningApi).toHaveBeenCalledWith(data)
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.updateScimProvisioing({ id: 1, name: 'Updated' })
      expect(result).toEqual({ id: 1, name: 'Updated' })
    })

    it('calls updateScimProvisioningApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.updateScimProvisioing({ id: 2 })
      expect(updateScimProvisioningApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('deleteScimProvisioning', () => {
    it('calls deleteScimProvisioningApi with id', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteScimProvisioning({ id: 3 })
      expect(deleteScimProvisioningApi).toHaveBeenCalledWith(3)
    })

    it('calls deleteScimProvisioningApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteScimProvisioning({ id: 3 })
      expect(deleteScimProvisioningApi).toHaveBeenCalledTimes(1)
    })

    it('passes only the id to deleteScimProvisioningApi', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.deleteScimProvisioning({ id: 99, name: 'ignored' })
      expect(deleteScimProvisioningApi).toHaveBeenCalledWith(99)
    })
  })

  describe('toggleScim', () => {
    it('calls toggleScimProvisioing with id and enabled=true', async () => {
      const wrapper = mountComponent()
      wrapper.vm.listRef = { refresh: vi.fn() }
      await wrapper.vm.toggleScim(1, true)
      expect(toggleScimProvisioing).toHaveBeenCalledWith(1, true)
    })

    it('calls toggleScimProvisioing with id and enabled=false', async () => {
      const wrapper = mountComponent()
      wrapper.vm.listRef = { refresh: vi.fn() }
      await wrapper.vm.toggleScim(4, false)
      expect(toggleScimProvisioing).toHaveBeenCalledWith(4, false)
    })

    it('calls toggleScimProvisioing exactly once per invocation', async () => {
      const wrapper = mountComponent()
      wrapper.vm.listRef = { refresh: vi.fn() }
      await wrapper.vm.toggleScim(1, true)
      expect(toggleScimProvisioing).toHaveBeenCalledTimes(1)
    })
  })

  describe('rendered crud slots', () => {
    const fns = {
      create: vi.fn(),
      refreshList: vi.fn(),
      remove: vi.fn(),
      edit: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
    }
    const refresh = vi.fn()
    const crud = (item) => ({
      name: 'FlotoCrudContainer',
      setup(_, { slots, expose }) {
        expose({ refresh })
        return () =>
          h(
            'div',
            Object.keys(slots).map((n) =>
              h(
                'div',
                { 'data-slot': n },
                slots[n]({ ...fns, item, processing: false, resetForm: vi.fn() })
              )
            )
          )
      },
    })
    const mountWith = async (item) => {
      const wrapper = fullMount(ScimProvisioningList, {
        global: {
          stubs: {
            ...slotStubs([
              'AdminPage',
              'MRow',
              'MCol',
              'MInput',
              'MIcon',
              'MButton',
              'MTooltip',
              'MSwitch',
              'FlotoAnchorLink',
              'FlotoDeleteBtn',
              'ScimProvisioningForm',
            ]),
            FlotoCrudContainer: crud(item),
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    beforeEach(() => Object.values(fns).forEach((f) => f.mockClear()))

    it('wires toolbar: search enterKey, refresh and create', async () => {
      const wrapper = await mountWith({ id: 1, name: 'S', description: '', enabled: true })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
      expect(fns.refreshList).toHaveBeenCalledTimes(1)
      await wrapper.find('[aria-label=refresh]').trigger('click')
      expect(fns.refreshList).toHaveBeenCalledTimes(2)
      await wrapper.find('#create-scim-provisioning-btn').trigger('click')
      expect(fns.create).toHaveBeenCalled()
    })

    it('toggles scim and refreshes the list', async () => {
      const wrapper = await mountWith({ id: 7, name: 'S', enabled: true })
      await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
      await flushPromises()
      expect(toggleScimProvisioing).toHaveBeenCalledWith(7, false)
      expect(refresh).toHaveBeenCalled()
    })

    it('renders row cells and fires edit/remove/submit/cancel', async () => {
      const wrapper = await mountWith({ id: 7, name: 'Row', description: '' })
      expect(wrapper.text()).toContain('Row')
      expect(wrapper.text()).toContain('---')
      expect(wrapper.text()).toContain('value_scim_provisioning')
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      expect(fns.edit).toHaveBeenCalled()
      await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(fns.remove).toHaveBeenCalled()
      await wrapper.find('#update-add-btn').trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      await wrapper.find('#cancel-btn').trigger('click')
      expect(fns.cancel).toHaveBeenCalled()
    })

    it('passes supported data and crud fns through to the list', async () => {
      const wrapper = await mountWith({ name: 'New' })
      const form = wrapper.findComponent({ name: 'ScimProvisioningForm' })
      expect(form.exists()).toBe(true)
      const state = wrapper.vm.$.setupState
      expect(state.supportedData.userMappingOptions).toEqual(['opt1'])
      await state.getScimProvisioningList(10, 0)
      expect(getScimProvisioningApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
      await state.deleteScimProvisioning({ id: 4 })
      expect(deleteScimProvisioningApi).toHaveBeenCalledWith(4)
      await state.createScimProvisioning({ a: 1 })
      expect(createScimProvisioningApi).toHaveBeenCalledWith({ a: 1 })
      await state.updateScimProvisioing({ id: 1 })
      expect(updateScimProvisioningApi).toHaveBeenCalledWith({ id: 1 })
    })
  })
})
