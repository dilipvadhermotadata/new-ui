import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const { selectorStub, spies } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const spies = { hide: vi.fn(), handleClose: vi.fn() }
  return {
    spies,
    selectorStub: defineComponent({
      name: 'KeywordSelector',
      props: [
        'availableKeywords',
        'moduleName',
        'subModuleName',
        'placement',
        'onlyContactNoPlaceholder',
      ],
      emits: ['selected', 'hide', 'is-open'],
      setup: (_, { slots }) => ({ ...spies }),
      render() {
        return h('div', { class: 'kw' }, this.$slots.default?.())
      },
    }),
  }
})
vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  __esModule: true,
  default: selectorStub,
}))

import SmsActionInput from '../sms-action-input.vue'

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
let textarea
const mountSms = (props = {}, modelValue = {}) => {
  const wrapper = mount(SmsActionInput, {
    attachTo: document.body,
    props: { useSmsContent: true, modelValue, moduleName: 'request', ...props },
    global: {
      stubs: {
        FlotoFormItem: FormItem,
        FlotoTagsPicker: slotStub('FlotoTagsPicker'),
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const last = (w) => w.emitted('update:modelValue').at(-1)[0]
const selectors = (w) => w.findAllComponents(selectorStub)
const itemBy = (w, id) => w.findAllComponents(FormItem).find((c) => c.props('id') === id)

beforeEach(() => {
  spies.hide.mockClear()
  spies.handleClose.mockClear()
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  textarea?.remove()
  textarea = null
})

describe('SmsActionInput sections', () => {
  it('shows only the sections that are switched on', () => {
    const none = mountSms({ useSmsContent: false })
    expect(none.findAllComponents(FormItem)).toHaveLength(0)
    const all = mountSms({ takeSms: true, takeTechnicianGroup: true, showCount: true })
    expect(all.findAllComponents(FormItem).map((f) => f.props('label'))).toEqual([
      'contact_no',
      'technician_group',
      'content',
      'character_count',
    ])
  })

  it('has no keyword pickers without a module', () => {
    const wrapper = mountSms({ takeSms: true, moduleName: undefined })
    expect(selectors(wrapper)).toHaveLength(0)
  })

  it('marks the content picker as a notification style on request', () => {
    const wrapper = mountSms({ isNotification: true })
    expect(selectors(wrapper)[0].classes()).toContain('keyword-style')
    expect(mountSms({}).findComponent(selectorStub).classes()).not.toContain('keyword-style')
  })

  it('shows the live character count', () => {
    const wrapper = mountSms({ showCount: true }, { content: 'hello' })
    expect(wrapper.findComponent({ name: 'MBadge' }).attributes('count')).toBe('5')
    expect(
      mountSms({ showCount: true }).findComponent({ name: 'MBadge' }).attributes('count')
    ).toBe('0')
  })

  it('writes contact numbers, groups and content through the model', async () => {
    const wrapper = mountSms({ takeSms: true, takeTechnicianGroup: true }, { content: 'c' })
    await emitModel(wrapper, 'FlotoTagsPicker', ['+1'])
    expect(last(wrapper)).toMatchObject({ contactNumber: ['+1'], content: 'c' })
    await emitModel(wrapper, 'FlotoTechnicianGroupPicker', [2])
    expect(last(wrapper).technicianGroups).toEqual([2])
    await emitModel(wrapper, FormItem, 'new text', { index: 2 })
    expect(last(wrapper).content).toBe('new text')
  })
})

describe('SmsActionInput contact validation', () => {
  const rules = (w) => w.findAllComponents(FormItem)[0].props('rules')

  it.each([
    ['no group option', { takeTechnicianGroup: false }, {}, true],
    [
      'group option, no groups picked',
      { takeTechnicianGroup: true },
      { technicianGroups: [] },
      true,
    ],
    ['group option, group picked', { takeTechnicianGroup: true }, { technicianGroups: [1] }, false],
  ])('%s -> required %s', (_n, props, model, required) => {
    const wrapper = mountSms({ takeSms: true, ...props }, model)
    expect(rules(wrapper)).toEqual({ required, max: 15 })
  })
})

describe('SmsActionInput keywords', () => {
  it('adds a contact placeholder once and closes the popup', async () => {
    const wrapper = mountSms({ takeSms: true }, { contactNumber: ['+1'] })
    selectors(wrapper)[0].vm.$emit('selected', { keyword: '$phone' })
    await nextTick()
    expect(last(wrapper).contactNumber).toEqual(['+1', '$phone'])
    expect(spies.hide).toHaveBeenCalledTimes(1)
  })

  it('does not duplicate a placeholder already present', async () => {
    const wrapper = mountSms({ takeSms: true }, { contactNumber: ['$phone'] })
    selectors(wrapper)[0].vm.$emit('selected', { keyword: '$phone' })
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(spies.hide).not.toHaveBeenCalled()
  })

  it('starts the contact list when none exists', async () => {
    const wrapper = mountSms({ takeSms: true })
    selectors(wrapper)[0].vm.$emit('selected', { keyword: '$phone' })
    await nextTick()
    expect(last(wrapper).contactNumber).toEqual(['$phone'])
  })

  const addTextarea = (value, caret) => {
    const holder = document.createElement('div')
    holder.id = 'smsContent'
    textarea = document.createElement('textarea')
    textarea.value = value
    holder.appendChild(textarea)
    document.body.appendChild(holder)
    textarea.setSelectionRange(caret, caret)
    const focus = vi.spyOn(textarea, 'focus')
    return { focus, holder }
  }

  it('inserts a content placeholder at the caret and restores focus after it', async () => {
    const wrapper = mountSms({ takeSms: true })
    const { focus, holder } = addTextarea('hello world', 5)
    selectors(wrapper)[1].vm.$emit('selected', { keyword: '$x' })
    expect(last(wrapper).content).toBe('hello $x  world')
    await nextTick()
    expect(focus).toHaveBeenCalled()
    expect(textarea.selectionStart).toBe(9)
    holder.remove()
  })

  it('ignores a content placeholder when the textarea is missing', () => {
    const wrapper = mountSms({})
    selectors(wrapper)[0].vm.$emit('selected', { keyword: '$x' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('refocuses the textarea when the keyword popup hides', () => {
    const wrapper = mountSms({})
    const { focus, holder } = addTextarea('abc', 0)
    selectors(wrapper)[0].vm.$emit('hide')
    expect(focus).toHaveBeenCalled()
    holder.remove()
    expect(() => selectors(wrapper)[0].vm.$emit('hide')).not.toThrow()
  })

  it('opening one popup closes the other, closing does nothing', async () => {
    const wrapper = mountSms({ takeSms: true })
    selectors(wrapper)[0].vm.$emit('is-open', true)
    expect(spies.handleClose).toHaveBeenCalledTimes(1)
    selectors(wrapper)[1].vm.$emit('is-open', true)
    expect(spies.handleClose).toHaveBeenCalledTimes(2)
    selectors(wrapper)[0].vm.$emit('is-open', false)
    selectors(wrapper)[1].vm.$emit('is-open', false)
    expect(spies.handleClose).toHaveBeenCalledTimes(2)
  })

  it('opens the contact placeholder picker on Space only', () => {
    const wrapper = mountSms({ takeSms: true })
    const tag = wrapper.find('[role="button"][tabindex="0"]')
    const click = vi.spyOn(tag.element, 'click')
    tag.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
    expect(click).not.toHaveBeenCalled()
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    tag.element.dispatchEvent(space)
    expect(space.defaultPrevented).toBe(true)
    expect(click).toHaveBeenCalledTimes(1)
  })
})
