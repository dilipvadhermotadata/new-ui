import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const formSave = vi.fn()
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
  },
}))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

vi.mock('../../components/qr-code-label-template-form.vue', () => ({
  default: {
    name: 'QRCodeLabelTemplateForm',
    props: ['formData', 'moduleName'],
    template: '<div />',
    methods: { handleSave: () => formSave() },
  },
}))

const getQRCodeLabelTemplatesApi = vi.fn(() => Promise.resolve([]))
const deleteQRCodeLabelTemplateApi = vi.fn(() => Promise.resolve({ id: 1 }))
const updateQRCodeLabelTemplateApi = vi.fn(() => Promise.resolve({ id: 1 }))
const createQRCodeLabelTemplateApi = vi.fn(() => Promise.resolve({ id: 2 }))

vi.mock('../../api/qr-code-label-template.api', () => ({
  getQRCodeLabelTemplatesApi: (...a) => getQRCodeLabelTemplatesApi(...a),
  deleteQRCodeLabelTemplateApi: (...a) => deleteQRCodeLabelTemplateApi(...a),
  updateQRCodeLabelTemplateApi: (...a) => updateQRCodeLabelTemplateApi(...a),
  createQRCodeLabelTemplateApi: (...a) => createQRCodeLabelTemplateApi(...a),
}))

import QRCodeLabelTemplateList from '../qr-code-label-template-list.vue'

describe('QRCodeLabelTemplateList', () => {
  it('mounts', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'assetTypeId',
      'description',
      'enable',
      'defaultSwitch',
      'actions',
    ])
  })

  it('availableModuleTabs has 3 entries', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    expect(wrapper.vm.$.setupState.availableModuleTabs).toHaveLength(3)
  })

  it('getQRCodeLabelTemplates calls api', async () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    wrapper.vm.$.setupState.searchTerm = 'q'
    await wrapper.vm.$.setupState.getQRCodeLabelTemplates(10, 0)
    expect(getQRCodeLabelTemplatesApi).toHaveBeenCalledWith({ name: 'q' }, 'asset_hardware', 10, 0)
  })

  it('deleteQRCodeLabelTemplate calls api', async () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    wrapper.vm.$.setupState.crudContainerRef = { refresh: vi.fn() }
    await wrapper.vm.$.setupState.deleteQRCodeLabelTemplate({ id: 1 })
    expect(deleteQRCodeLabelTemplateApi).toHaveBeenCalledWith('asset_hardware', 1)
  })

  it('updateQRCodeLabelTemplate calls api', async () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    wrapper.vm.$.setupState.crudContainerRef = { refresh: vi.fn() }
    await wrapper.vm.$.setupState.updateQRCodeLabelTemplate({ id: 5, name: 'n' })
    expect(updateQRCodeLabelTemplateApi).toHaveBeenCalled()
  })

  it('addQRCodeLabelTemplate adds enabled: true', async () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    await wrapper.vm.$.setupState.addQRCodeLabelTemplate({ name: 'x' })
    expect(createQRCodeLabelTemplateApi).toHaveBeenCalledWith(
      'asset_hardware',
      expect.objectContaining({ enabled: true, name: 'x' })
    )
  })

  it('handleClone removes id and renames item', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    const createFn = vi.fn()
    wrapper.vm.$.setupState.handleClone(createFn, { id: 1, name: 'foo', default: true })
    expect(createFn).toHaveBeenCalledWith(
      expect.objectContaining({ cloneId: 1, name: expect.stringContaining('foo') })
    )
    const arg = createFn.mock.calls[0][0]
    expect(arg.id).toBeUndefined()
    expect(arg.default).toBeUndefined()
  })

  it('handleSubmit calls form save then submit', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    const handleSave = vi.fn()
    wrapper.vm.$.setupState.formRef = { handleSave }
    const submitFn = vi.fn()
    wrapper.vm.$.setupState.handleSubmit(submitFn)
    expect(handleSave).toHaveBeenCalled()
    vi.runAllTimers()
    expect(submitFn).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('refresh delegates to crudContainerRef', () => {
    const wrapper = shallowMount(QRCodeLabelTemplateList)
    const r = vi.fn()
    wrapper.vm.$.setupState.crudContainerRef = { refresh: r }
    wrapper.vm.$.setupState.refresh()
    expect(r).toHaveBeenCalled()
  })

  it('renders all slot templates', () => {
    const slotProps = {
      create: vi.fn(),
      refreshList: vi.fn(),
      item: { id: 5, name: 'a', assetTypeId: 1, enabled: true, default: false, canDelete: true },
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      update: vi.fn(),
      processing: false,
      resetForm: vi.fn(),
    }
    const stubs = {
      FlotoCrudContainer: {
        template: `
          <div>
            <slot name="add-controls" v-bind="slotProps" />
            <slot name="form-header" v-bind="slotProps" />
            <slot name="form-items" v-bind="slotProps" />
            <slot name="form-actions" v-bind="slotProps" />
            <slot name="name" v-bind="slotProps" />
            <slot name="assetTypeId" v-bind="slotProps" />
            <slot name="enable" v-bind="slotProps" />
            <slot name="defaultSwitch" v-bind="slotProps" />
            <slot name="actions" v-bind="slotProps" />
          </div>
        `,
        setup() {
          return { slotProps }
        },
      },
    }
    const w = mount(QRCodeLabelTemplateList, { global: { stubs } })
    expect(w.html()).toBeTruthy()
  })
})

describe('QRCodeLabelTemplateList slot behaviour', () => {
  const create = vi.fn()
  const refreshList = vi.fn()
  const edit = vi.fn()
  const remove = vi.fn()
  const update = vi.fn()
  const submit = vi.fn()
  const cancel = vi.fn()
  const resetForm = vi.fn()
  let item
  const stubs = {
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'defaultItem'],
      setup(props, { slots, expose }) {
        expose({ refresh: refreshContainer })
        const slotProps = () => ({
          create,
          refreshList,
          item,
          submit,
          cancel,
          edit,
          remove,
          update,
          processing: false,
          resetForm,
        })
        return () =>
          h(
            'div',
            [
              'add-controls',
              'form-header',
              'form-items',
              'form-actions',
              'name',
              'assetTypeId',
              'enable',
              'defaultSwitch',
              'actions',
            ].map((n) => h('div', { class: `slot-${n}` }, slots[n]?.(slotProps())))
          )
      },
    },
    MInput: {
      name: 'MInput',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      template: '<div />',
    },
    MTab: {
      name: 'MTab',
      props: ['activeKey'],
      emits: ['update:activeKey', 'change'],
      template: '<div><slot /></div>',
    },
    MSwitch: {
      name: 'MSwitch',
      props: ['checked', 'disabled'],
      emits: ['change'],
      template: '<div />',
    },
    MButton: {
      name: 'MButton',
      emits: ['click'],
      setup(_, { slots, attrs, emit }) {
        return () => h('button', { id: attrs.id, onClick: () => emit('click') }, slots.default?.())
      },
    },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      emits: ['confirm'],
      template: '<div />',
    },
    FlotoAssetTypePicker: {
      name: 'FlotoAssetTypePicker',
      props: ['modelValue'],
      template: '<div />',
    },
    MTooltip: {
      name: 'MTooltip',
      setup(_, { slots }) {
        return () => h('div', [slots.trigger?.(), slots.default?.()])
      },
    },
  }
  const refreshContainer = vi.fn()
  const mountIt = () => mount(QRCodeLabelTemplateList, { global: { stubs } })

  beforeEach(() => {
    vi.clearAllMocks()
    item = { id: 5, name: 'a', assetTypeId: 1, enabled: true, default: false, canDelete: true }
  })

  it('refreshes the list when the search term changes and on tab change', async () => {
    const w = mountIt()
    w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'abc')
    await w.vm.$nextTick()
    expect(refreshList).toHaveBeenCalled()
    refreshList.mockClear()
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'asset_software')
    w.findComponent({ name: 'MTab' }).vm.$emit('change')
    expect(refreshList).toHaveBeenCalledTimes(1)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'QRCodeLabelTemplateForm' }).props('moduleName')).toBe(
      'asset_software'
    )
  })

  it('creates a template from the add button', async () => {
    const w = mountIt()
    await w
      .findAll('button')
      .find((b) => b.text() === 'add_label_templates')
      .trigger('click')
    expect(create).toHaveBeenCalled()
  })

  it('shows edit/add header and update/add button labels based on item id', async () => {
    const w = mountIt()
    expect(w.find('.slot-form-header').text()).toBe('value_label_templates')
    expect(w.find('#update-add-btn').text()).toBe('update')
    item = { name: 'new' }
    const w2 = mountIt()
    expect(w2.find('#update-add-btn').text()).toBe('add')
  })

  it('saves the form and then submits on the primary button, cancel button cancels', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('#update-add-btn').trigger('click')
    expect(formSave).toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()
    vi.runAllTimers()
    vi.useRealTimers()
    expect(submit).toHaveBeenCalled()
    await w.find('#cancel-btn').trigger('click')
    expect(cancel).toHaveBeenCalled()
  })

  it('passes the item and reset function to the form', () => {
    const w = mountIt()
    expect(w.findComponent({ name: 'QRCodeLabelTemplateForm' }).props('formData')).toEqual(item)
  })

  it('name link starts editing', async () => {
    const w = mountIt()
    await w.find('.slot-name a').trigger('click')
    expect(edit).toHaveBeenCalled()
  })

  it('enable switch updates enabled and is locked for the enabled default', () => {
    item = { ...item, default: true, enabled: true }
    const w = mountIt()
    const sw = w.find('.slot-enable').findComponent({ name: 'MSwitch' })
    expect(sw.props('disabled')).toBe(true)
    sw.vm.$emit('change', false)
    expect(update).toHaveBeenCalledWith({ ...item, enabled: false })
  })

  it('default switch updates default and is locked once default', () => {
    const w = mountIt()
    const sw = w.find('.slot-defaultSwitch').findComponent({ name: 'MSwitch' })
    expect(sw.props('disabled')).toBeFalsy()
    sw.vm.$emit('change', true)
    expect(update).toHaveBeenCalledWith({ ...item, default: true })
  })

  it('clones from the actions column and edits, hides delete for defaults', async () => {
    const w = mountIt()
    const buttons = w.find('.slot-actions').findAll('button')
    await buttons[0].trigger('click')
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ cloneId: 5, name: 'copy_of a' }))
    await buttons[1].trigger('click')
    expect(edit).toHaveBeenCalled()
    const del = w.find('.slot-actions').findComponent({ name: 'FlotoDeleteBtn' })
    expect(del.classes()).not.toContain('invisible')
    del.vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
    item = { ...item, default: true }
    const w2 = mountIt()
    expect(w2.find('.slot-actions').findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain(
      'invisible'
    )
  })

  it('delete and update refresh the container list', async () => {
    const w = mountIt()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('deleteFn')({ id: 3 })
    await crud.props('updateFn')({ id: 3 })
    expect(refreshContainer).toHaveBeenCalledTimes(2)
  })
})
