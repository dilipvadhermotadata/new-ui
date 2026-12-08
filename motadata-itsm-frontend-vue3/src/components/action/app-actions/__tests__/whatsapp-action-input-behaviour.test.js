import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { emitModel } from '@tests/helpers/emit-model'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const { selectorStub, pickerStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    selectorStub: defineComponent({
      name: 'KeywordSelector',
      props: ['availableKeywords', 'moduleName', 'subModuleName', 'placement'],
      emits: ['selected', 'hide'],
      render: () => h('div', { class: 'kw' }),
    }),
    pickerStub: defineComponent({
      name: 'EmailNotificationPicker',
      props: ['moduleName', 'serviceCatalogId'],
      emits: ['selected'],
      render() {
        return h('div', { class: 'enp' }, this.$slots.trigger?.({ toggle: () => {} }))
      },
    }),
  }
})
vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  __esModule: true,
  default: selectorStub,
}))
vi.mock('@/components/data-picker/email-notification-picker.vue', () => ({
  __esModule: true,
  default: pickerStub,
}))

import WhatsAppActionInput from '../whatsapp-action-input.vue'

const FormItem = defineComponent({
  name: 'FlotoFormItem',
  props: ['id', 'label', 'rules', 'modelValue'],
  emits: ['update:modelValue'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'fi' }, [slots.default?.(), slots['before-input']?.()]),
})

let wrappers = []
let holder
const mountWa = (props = {}, modelValue = {}) => {
  const wrapper = mount(WhatsAppActionInput, {
    attachTo: document.body,
    props: { useEmailContent: true, modelValue, moduleName: 'request', ...props },
    global: { stubs: { FlotoFormItem: FormItem } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const last = (w) => w.emitted('update:modelValue').at(-1)[0]
const item = (w, label) => w.findAllComponents(FormItem).find((c) => c.props('label') === label)

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  holder?.remove()
  holder = null
})

describe('WhatsAppActionInput sections', () => {
  it('renders only the enabled sections', () => {
    expect(mountWa({ useEmailContent: false }).findAllComponents(FormItem)).toHaveLength(0)
    const all = mountWa({ useEmail: true, useTechnicianGroup: true })
    expect(all.findAllComponents(FormItem).map((f) => f.props('label'))).toEqual([
      'contact_no',
      'technician_group',
      'content',
    ])
  })

  it('offers template insertion only when templates and content are both on', () => {
    expect(mountWa().findComponent(pickerStub).exists()).toBe(true)
    expect(
      mountWa({ useEmailNotificationTemplate: false }).findComponent(pickerStub).exists()
    ).toBe(false)
    expect(mountWa({ useEmailContent: false }).findComponent(pickerStub).exists()).toBe(false)
  })

  it('writes numbers, groups and content into the model', async () => {
    const wrapper = mountWa({ useEmail: true, useTechnicianGroup: true }, { whatsAppContent: 'c' })
    await emitModel(wrapper, 'FlotoTagsPicker', ['+1'])
    expect(last(wrapper)).toMatchObject({ notifyNumbers: ['+1'], whatsAppContent: 'c' })
    await emitModel(wrapper, 'FlotoTechnicianGroupPicker', [3])
    expect(last(wrapper).groupIds).toEqual([3])
    await emitModel(wrapper, FormItem, 'hi', { index: 2 })
    expect(last(wrapper).whatsAppContent).toBe('hi')
  })

  it('choosing a template replaces the content and re-keys the editor', async () => {
    const wrapper = mountWa({}, { whatsAppContent: 'old', groupIds: [1] })
    const before = wrapper.findAll('.fi').length
    wrapper.findComponent(pickerStub).vm.$emit('selected', { whatsAppContent: 'tpl' })
    await nextTick()
    expect(last(wrapper)).toMatchObject({ whatsAppContent: 'tpl', groupIds: [1] })
    expect(wrapper.vm.$.setupState.whatsAppContentRenderCount).toBe(2)
    expect(wrapper.findAll('.fi').length).toBe(before)
  })
})

describe('WhatsAppActionInput validation', () => {
  it.each([
    ['no groups', {}, true],
    ['empty groups', { groupIds: [] }, true],
    ['groups picked', { groupIds: [1] }, false],
  ])('contact number, %s -> required %s', (_n, model, required) => {
    const wrapper = mountWa({ useEmail: true }, model)
    expect(item(wrapper, 'contact_no').props('rules')).toEqual({ required, contact_number: true })
  })

  it.each([
    ['no numbers', {}, true],
    ['empty numbers', { notifyNumbers: [] }, true],
    ['numbers present', { notifyNumbers: ['+1'] }, false],
  ])('technician group, %s -> required %s', (_n, model, required) => {
    const wrapper = mountWa({ useTechnicianGroup: true }, model)
    expect(item(wrapper, 'technician_group').props('rules')).toEqual({ required })
  })
})

describe('WhatsAppActionInput keywords', () => {
  const addTextarea = (value, caret) => {
    holder = document.createElement('div')
    holder.id = 'whatsappcontentinput'
    const ta = document.createElement('textarea')
    ta.value = value
    holder.appendChild(ta)
    document.body.appendChild(holder)
    ta.setSelectionRange(caret, caret)
    return { ta, focus: vi.spyOn(ta, 'focus') }
  }

  it('inserts a placeholder at the caret and restores focus', async () => {
    const wrapper = mountWa()
    const { ta, focus } = addTextarea('hello world', 5)
    wrapper.findComponent(selectorStub).vm.$emit('selected', { keyword: '$x' })
    expect(last(wrapper).whatsAppContent).toBe('hello $x  world')
    await nextTick()
    expect(focus).toHaveBeenCalled()
    expect(ta.selectionStart).toBe(9)
  })

  it('does nothing when the textarea is not in the DOM', () => {
    const wrapper = mountWa()
    wrapper.findComponent(selectorStub).vm.$emit('selected', { keyword: '$x' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('refocuses the textarea when the popup hides, and tolerates its absence', () => {
    const wrapper = mountWa()
    expect(() => wrapper.findComponent(selectorStub).vm.$emit('hide')).not.toThrow()
    const { focus } = addTextarea('abc', 0)
    wrapper.findComponent(selectorStub).vm.$emit('hide')
    expect(focus).toHaveBeenCalled()
  })

  it('passes the module context to the keyword picker', () => {
    const wrapper = mountWa({ subModuleName: 'laptop', keywordPlacement: 'topLeft' })
    expect(wrapper.findComponent(selectorStub).props()).toMatchObject({
      moduleName: 'request',
      subModuleName: 'laptop',
      placement: 'topLeft',
    })
  })
})
