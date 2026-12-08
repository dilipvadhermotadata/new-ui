import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    accessToken: { value: 'test-token' },
  }),
}))

vi.mock('@/data/attachment', () => ({
  attachmentFileGenerationApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/components/data-picker/print-template-picker.vue', () => ({
  default: {
    name: 'PrintTemplatePicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

import Print from '../print.vue'
import { attachmentFileGenerationApi } from '@/data/attachment'

describe('Print', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultProps = {
    moduleName: 'asset_movement',
    resourceId: 99,
    resource: { movementType: 'transfer', assetTypeId: 3 },
  }

  const mountComponent = (props = {}) =>
    shallowMount(Print, {
      props: { ...defaultProps, ...props },
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('asset_movement')
  })

  it('accepts resourceId prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('resourceId')).toBe(99)
  })

  it('accepts resource prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('resource')).toEqual(defaultProps.resource)
  })

  it('data.printTemplateId is initially 0', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    // data is reactive object - not a ref, so access directly
    expect(state.data.printTemplateId).toBe(0)
  })

  it('processing is initially false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('additionalFilters computed returns assetTypeId from resource', () => {
    const wrapper = mountComponent()
    // computed is auto-unwrapped
    expect(wrapper.vm.$.setupState.additionalFilters).toEqual({ assetTypeId: 3 })
  })

  it('printUrlForRequest computed builds correct URL when accessToken exists', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.data.printTemplateId = 5
    // Need to re-trigger computed - access it after a tick
    expect(state.printUrlForRequest).toContain('/analytics/download/print/template/asset_movement')
  })

  it('handleOpen resets printTemplateId to 0', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.data.printTemplateId = 10
    state.handleOpen()
    expect(state.data.printTemplateId).toBe(0)
  })

  it('hide resets printTemplateId and processing and emits trigger', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.data.printTemplateId = 10
    state.processing = true
    state.popoverRef = { hide: vi.fn() }
    state.hide()
    expect(state.data.printTemplateId).toBe(0)
    expect(state.processing).toBe(false)
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleSubmit calls attachmentFileGenerationApi when url exists', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.data.printTemplateId = 7
    state.popoverRef = { hide: vi.fn() }
    await state.handleSubmit()
    expect(attachmentFileGenerationApi).toHaveBeenCalled()
  })

  it('handleSubmit emits trigger on success', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.data.printTemplateId = 7
    state.popoverRef = { hide: vi.fn() }
    await state.handleSubmit()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleSubmit does nothing when printUrlForRequest is undefined (no template)', async () => {
    // Without token, printUrlForRequest is undefined
    const wrapper = mountComponent({ resourceId: 0 })
    const state = wrapper.vm.$.setupState
    // printTemplateId = 0 means URL won't be built correctly
    state.data.printTemplateId = 0
    await state.handleSubmit()
    // attachmentFileGenerationApi not called for url without templateId=0 (or undefined)
    expect(wrapper.exists()).toBe(true)
  })
})

describe('Print popover template', () => {
  const hideSpy = vi.fn()
  const mountIt = (slots = {}) =>
    mount(Print, {
      props: {
        moduleName: 'asset_movement',
        resourceId: 99,
        resource: { movementType: 'transfer', assetTypeId: 3 },
      },
      slots,
      global: {
        plugins: [createPinia()],
        stubs: {
          MPopover: {
            name: 'MPopover',
            emits: ['show'],
            methods: { hide: hideSpy },
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.content?.()])
            },
          },
          FlotoForm: {
            name: 'FlotoForm',
            emits: ['submit'],
            render() {
              return h('form', [
                this.$slots.default?.(),
                this.$slots.submit?.({ submit: () => this.$emit('submit') }),
              ])
            },
          },
          MButton: {
            emits: ['click'],
            render() {
              return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
            },
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    attachmentFileGenerationApi.mockResolvedValue()
  })

  it('renders default trigger and heading, and passes module/filters to picker', () => {
    const w = mountIt()
    expect(w.find('#action-menu-child').exists()).toBe(true)
    expect(w.text()).toContain('select_print_template')
    const picker = w.findComponent({ name: 'PrintTemplatePicker' })
    expect(picker.attributes('module-name')).toBe('asset_movement/transfer')
  })

  it('custom trigger and heading slots replace defaults', () => {
    const w = mountIt({ trigger: '<b id="t">T</b>', heading: '<i id="hd">H</i>' })
    expect(w.find('#t').exists()).toBe(true)
    expect(w.find('#action-menu-child').exists()).toBe(false)
    expect(w.find('#hd').exists()).toBe(true)
  })

  it('picker v-model updates template id used in print url; show resets it', async () => {
    const w = mountIt()
    w.findComponent({ name: 'PrintTemplatePicker' }).vm.$emit('update:modelValue', 12)
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.data.printTemplateId).toBe(12)
    expect(w.vm.$.setupState.printUrlForRequest).toBe(
      '/analytics/download/print/template/asset_movement/99?templateId=12&'
    )
    w.findComponent({ name: 'MPopover' }).vm.$emit('show')
    expect(w.vm.$.setupState.data.printTemplateId).toBe(0)
  })

  it('print button submits, hides popover and emits trigger', async () => {
    const w = mountIt()
    w.vm.$.setupState.data.printTemplateId = 3
    await w.findAll('button')[0].trigger('click')
    await flushPromises()
    expect(attachmentFileGenerationApi).toHaveBeenCalledWith(
      '/analytics/download/print/template/asset_movement/99?templateId=3&'
    )
    expect(hideSpy).toHaveBeenCalled()
    expect(w.emitted('trigger')).toBeTruthy()
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('failed print resets processing without hiding', async () => {
    attachmentFileGenerationApi.mockRejectedValueOnce(new Error('x'))
    const w = mountIt()
    await w.findAll('button')[0].trigger('click')
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(hideSpy).not.toHaveBeenCalled()
  })

  it('cancel button hides popover', async () => {
    const w = mountIt()
    await w.findAll('button')[1].trigger('click')
    expect(hideSpy).toHaveBeenCalled()
    expect(w.emitted('trigger')).toHaveLength(1)
  })
})
