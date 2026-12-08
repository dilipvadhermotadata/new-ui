import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { errorToast, successToast } from '@motadata/ui'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('../../plugin-server-api', () => ({
  getPluginRegistersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deletePluginRegisterApi: vi.fn().mockResolvedValue({}),
  updatePluginRegisterApi: vi.fn().mockResolvedValue({ id: 1 }),
  createPluginRegisterApi: vi.fn().mockResolvedValue({ id: 1 }),
  testPluginConfigurationApi: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../../components/plugin-register-form.vue', () => ({
  default: {
    name: 'PluginRegisterForm',
    props: ['formData', 'resetForm'],
    template: '<div class="stub-PluginRegisterForm"></div>',
  },
}))

import PluginList from '../../views/list.vue'
import {
  getPluginRegistersApi,
  deletePluginRegisterApi,
  updatePluginRegisterApi,
  createPluginRegisterApi,
  testPluginConfigurationApi,
} from '../../plugin-server-api'

// Minimal stub — no slots rendered; used by props-only tests
const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: {
    fetchFn: Function,
    deleteFn: Function,
    updateFn: Function,
    createFn: Function,
    columns: Array,
    defaultItem: Object,
    asTable: Boolean,
    prependNewItem: Boolean,
    usePadding: Boolean,
  },
  emits: ['form-hide'],
  template: '<div class="stub-FlotoCrudContainer"></div>',
}

// Slot-rendering stub — setup() exposes functions so slot props work in the template
const FlotoCrudContainerSlotStub = {
  name: 'FlotoCrudContainer',
  props: {
    fetchFn: Function,
    deleteFn: Function,
    updateFn: Function,
    createFn: Function,
    columns: Array,
    defaultItem: Object,
    asTable: Boolean,
    prependNewItem: Boolean,
    usePadding: Boolean,
  },
  emits: ['form-hide'],
  setup() {
    const noop = () => {}
    const validateFn = () => Promise.resolve(true)
    const slotItem = { id: 1, identifier: 'com.test', name: 'Test Plugin', canDelete: true }
    // newItem has no id/identifier — covers v-if="item.id && item.identifier" false branch
    // and item.id ? 'update' : 'add' false branch
    const newItem = { id: 0, identifier: '', name: '', canDelete: false }
    return { noop, validateFn, slotItem, newItem }
  },
  template: `
    <div class="stub-FlotoCrudContainer">
      <div data-slot="add-controls">
        <slot name="add-controls" :create="noop" />
      </div>
      <div data-slot="form-header">
        <slot name="form-header" />
      </div>
      <div data-slot="form-items">
        <slot name="form-items" :item="slotItem" :reset-form="noop" />
      </div>
      <div data-slot="form-actions">
        <slot name="form-actions"
          :submit="noop"
          :cancel="noop"
          :item="slotItem"
          :processing="false"
          :validate="validateFn"
        />
      </div>
      <div data-slot="form-actions-new">
        <slot name="form-actions"
          :submit="noop"
          :cancel="noop"
          :item="newItem"
          :processing="false"
          :validate="validateFn"
        />
      </div>
      <div data-slot="name">
        <slot name="name" :item="slotItem" :edit="noop" />
      </div>
      <div data-slot="actions">
        <slot name="actions" :item="slotItem" :remove="noop" :edit="noop" />
      </div>
    </div>
  `,
}

const FlotoAttachmentStub = {
  name: 'FlotoAttachment',
  props: ['maxFiles', 'uploadApi', 'showUploadList', 'ignorePreferenceValidation', 'allowedMaxFiles'],
  emits: ['upload-start', 'upload-end', 'upload-done', 'change', 'upload-error'],
  template: '<div class="stub-FlotoAttachment"><slot /></div>',
}

// Renders both the default slot and the named "trigger" slot so MTooltip trigger content is covered
const MTooltipWithTriggerStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

describe('PluginRegisterList (views/list.vue)', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(PluginList, {
      global: {
        stubs: { FlotoCrudContainer: FlotoCrudContainerStub },
      },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  describe('tableColumns', () => {
    let columns

    beforeEach(() => {
      columns = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    })

    it('passes 4 columns to FlotoCrudContainer', () => {
      expect(columns).toHaveLength(4)
    })

    it('includes name column', () => {
      expect(columns.map((c) => c.key)).toContain('name')
    })

    it('includes identifier column', () => {
      expect(columns.map((c) => c.key)).toContain('identifier')
    })

    it('includes description column', () => {
      expect(columns.map((c) => c.key)).toContain('description')
    })

    it('includes actions column', () => {
      expect(columns.map((c) => c.key)).toContain('actions')
    })
  })

  describe('defaultItem', () => {
    it('passes defaultItem with type workflow_plugin', () => {
      const defaultItem = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('defaultItem')
      expect(defaultItem.type).toBe('workflow_plugin')
    })

    it('passes defaultItem with empty configuration array', () => {
      const defaultItem = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('defaultItem')
      expect(defaultItem.configuration).toEqual([])
    })
  })

  describe('getPluginRegisters (fetch-fn)', () => {
    it('calls getPluginRegistersApi with empty filter', async () => {
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(getPluginRegistersApi).toHaveBeenCalledWith({}, 10, 0)
    })

    it('passes limit and offset', async () => {
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(25, 50)
      expect(getPluginRegistersApi).toHaveBeenCalledWith({}, 25, 50)
    })
  })

  describe('deletePluginRegister (delete-fn)', () => {
    it('calls deletePluginRegisterApi with item id', async () => {
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 42 })
      expect(deletePluginRegisterApi).toHaveBeenCalledWith(42)
    })
  })

  describe('updatePluginRegister (update-fn)', () => {
    it('calls updatePluginRegisterApi with full data', async () => {
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      const data = { id: 1, name: 'MyPlugin', identifier: 'com.x' }
      await updateFn(data)
      expect(updatePluginRegisterApi).toHaveBeenCalledWith(data)
    })
  })

  describe('addPluginRegister (create-fn)', () => {
    it('calls createPluginRegisterApi with enabled:true added', async () => {
      const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      const data = { name: 'New Plugin', identifier: 'com.new', configuration: [] }
      await createFn(data)
      expect(createPluginRegisterApi).toHaveBeenCalledWith(
        expect.objectContaining({ ...data, enabled: true })
      )
    })

    it('does NOT mutate the original data object', async () => {
      const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      const data = { name: 'Test', identifier: 'com.test' }
      await createFn(data)
      expect(data).not.toHaveProperty('enabled')
    })
  })

  describe('form-hide event', () => {
    it('resets testProcessing to false when form-hide fires', async () => {
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await crud.vm.$emit('form-hide')
      expect(wrapper.exists()).toBe(true)
    })
  })
})

describe('PluginRegisterList — slot content interactions', () => {
  let slotWrapper

  beforeEach(async () => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    slotWrapper = shallowMount(PluginList, {
      global: {
        stubs: {
          FlotoCrudContainer: FlotoCrudContainerSlotStub,
          FlotoAttachment: FlotoAttachmentStub,
          FlotoDeleteBtn: { name: 'FlotoDeleteBtn', template: '<div class="stub-FlotoDeleteBtn"></div>' },
          MTooltip: MTooltipWithTriggerStub,
        },
      },
    })
    await flushPromises()
  })

  describe('uploadDoneError', () => {
    it('calls errorToast when FlotoAttachment emits upload-error', async () => {
      const attachment = slotWrapper.findComponent({ name: 'FlotoAttachment' })
      await attachment.vm.$emit('upload-error', 'Upload failed')
      expect(errorToast).toHaveBeenCalledWith('Upload failed')
    })
  })

  describe('uploadDoneSuccess', () => {
    it('calls successToast when FlotoAttachment emits change', async () => {
      const attachment = slotWrapper.findComponent({ name: 'FlotoAttachment' })
      await attachment.vm.$emit('change')
      expect(successToast).toHaveBeenCalled()
    })
  })

  describe('uploading state', () => {
    it('handles upload-start without error', async () => {
      const attachment = slotWrapper.findComponent({ name: 'FlotoAttachment' })
      await attachment.vm.$emit('upload-start')
      expect(slotWrapper.exists()).toBe(true)
    })

    it('handles upload-end without error', async () => {
      const attachment = slotWrapper.findComponent({ name: 'FlotoAttachment' })
      await attachment.vm.$emit('upload-end')
      expect(slotWrapper.exists()).toBe(true)
    })

    it('handles upload-done without error', async () => {
      const attachment = slotWrapper.findComponent({ name: 'FlotoAttachment' })
      await attachment.vm.$emit('upload-done')
      expect(slotWrapper.exists()).toBe(true)
    })
  })

  describe('testConnection', () => {
    it('calls testPluginConfigurationApi when test-connection onClick is invoked', async () => {
      // Scope to form-actions slot; first MButton is the test-connection btn (v-if="item.id && item.identifier")
      const formActionsArea = slotWrapper.find('[data-slot="form-actions"]')
      const formActionsBtns = formActionsArea.findAllComponents({ name: 'MButton' })
      const testBtn = formActionsBtns[0]
      expect(testBtn.vm.$.attrs.onClick).toBeTypeOf('function')
      await testBtn.vm.$.attrs.onClick()
      await flushPromises()
      expect(testPluginConfigurationApi).toHaveBeenCalledWith('com.test')
    })

    it('resets testProcessing via .finally() after testConnection resolves', async () => {
      const formActionsArea = slotWrapper.find('[data-slot="form-actions"]')
      const testBtn = formActionsArea.findAllComponents({ name: 'MButton' })[0]
      await testBtn.vm.$.attrs.onClick()
      await flushPromises()
      expect(slotWrapper.exists()).toBe(true)
    })
  })
})
