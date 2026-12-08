import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

const ws = vi.hoisted(() => ({
  acceptElicitation: null,
  declineElicitation: null,
  cancelElicitation: null,
  elicitationHistory: null,
}))
const api = vi.hoisted(() => ({ fetchForSchema: null, getDependent: null }))

vi.mock('../../../composables/useAiChat', () => ({
  useAiChat: () => ({ webSocket: ws }),
}))
vi.mock('../../../composables/useElicitationDataFetcher', () => ({
  useElicitationDataFetcher: () => ({ fetchForSchema: (...a) => api.fetchForSchema(...a) }),
}))
vi.mock('@modules/form/form-api', () => ({
  getDependentValuesApi: (...a) => api.getDependent(...a),
}))

import ElicitationMessage from '../ElicitationMessage.vue'

const wrappers = []

function mountCmp(request) {
  const w = mount(ElicitationMessage, {
    props: { request: { id: 'r1', message: 'Fill this', ...request } },
    global: { stubs: { FlotoForm: slotStub('FlotoForm') } },
  })
  wrappers.push(w)
  return w
}

const schema = (properties, required = []) => ({ properties, required })
const submitForm = (w) => w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
const button = (w, label) => w.findAll('.stub-MButton').find((b) => b.text() === label)

beforeEach(() => {
  vi.useFakeTimers()
  ws.acceptElicitation = vi.fn()
  ws.declineElicitation = vi.fn()
  ws.cancelElicitation = vi.fn()
  ws.elicitationHistory = ref([])
  api.fetchForSchema = vi.fn().mockResolvedValue(undefined)
  api.getDependent = vi.fn().mockResolvedValue([{ id: 1 }])
})

afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('ElicitationMessage field types', () => {
  it('shows a const field read-only and submits its value', async () => {
    const w = mountCmp({
      schema: schema({ action: { type: 'string', title: 'Action', const: 'approve' } }),
    })
    await flushPromises()
    expect(w.text()).toContain('Action')
    expect(w.text()).toContain('approve')
    expect(w.find('.stub-FlotoFormItem').exists()).toBe(false)
    submitForm(w)
    await flushPromises()
    expect(ws.acceptElicitation).toHaveBeenCalledWith({ action: 'approve' })
  })

  it('renders an enum as a dropdown with options and a required rule', async () => {
    const w = mountCmp({
      schema: schema({ color: { type: 'string', enum: ['red', 'blue'] } }, ['color']),
    })
    await flushPromises()
    expect(w.find('.stub-FlotoFormItem').attributes('rules')).toBe('required')
    expect(w.find('.stub-FlotoFormItem').attributes('label')).toBe('Color')
    expect(w.find('.stub-FlotoDropdownPicker').attributes('placeholder')).toBe('select_field')
  })

  it('uses the field description as the dropdown placeholder', async () => {
    const w = mountCmp({
      schema: schema({ color: { type: 'string', enum: ['red'], description: 'Pick a colour' } }),
    })
    await flushPromises()
    expect(w.find('.stub-FlotoDropdownPicker').attributes('placeholder')).toBe('Pick a colour')
    expect(w.find('.stub-FlotoFormItem').attributes('rules')).toBe('')
  })

  it('renders a boolean as a checkbox defaulting to false', async () => {
    const w = mountCmp({
      schema: schema({ agree: { type: 'boolean', title: 'Agree', description: 'I agree' } }),
    })
    await flushPromises()
    expect(w.find('.stub-FlotoCheckbox').text()).toBe('I agree')
    submitForm(w)
    expect(ws.acceptElicitation).toHaveBeenCalledWith({ agree: false })
  })

  it('renders a textarea widget and a plain text input with their placeholders', async () => {
    const w = mountCmp({
      schema: schema(
        {
          note: { type: 'string', 'x-widget': 'textarea', description: 'Write a note' },
          name: { type: 'string', description: 'Your name' },
        },
        ['note']
      ),
    })
    await flushPromises()
    const items = w.findAll('.stub-FlotoFormItem')
    expect(items[0].attributes('type')).toBe('textarea')
    expect(items[0].attributes('rules')).toBe('required')
    expect(items[0].attributes('placeholder')).toBe('Write a note')
    expect(items[1].attributes('type')).toBeUndefined()
    expect(items[1].attributes('rules')).toBe('')
  })

  it('initialises defaults, then submits the whole payload', async () => {
    const w = mountCmp({
      schema: schema({
        a: { type: 'string', default: 'x' },
        b: { type: 'string' },
        c: { type: 'boolean' },
      }),
    })
    await flushPromises()
    submitForm(w)
    expect(ws.acceptElicitation).toHaveBeenCalledWith({ a: 'x', b: null, c: false })
  })

  it('builds the title from the property name when no title is given', async () => {
    const w = mountCmp({ schema: schema({ ticket_id: { type: 'string' } }) })
    await flushPromises()
    expect(w.find('.stub-FlotoFormItem').attributes('label')).toBe('Ticket id')
  })
})

describe('ElicitationMessage module value inputs', () => {
  const xField = (extra = {}) => ({
    type: 'string',
    title: 'Group',
    'x-module': 'group',
    'x-propKey': 'group',
    ...extra,
  })

  it('shows a loading state while data is fetched, then the value input', async () => {
    let release
    api.fetchForSchema = vi.fn(() => new Promise((r) => (release = r)))
    const w = mountCmp({ schema: schema({ group: xField() }) })
    await flushPromises()
    expect(w.text()).toContain('loading')
    expect(w.find('.stub-FlotoForm').exists()).toBe(false)
    release()
    await flushPromises()
    expect(w.text()).not.toContain('loading')
    const input = w.find('.stub-FlotoValueInput')
    expect(input.attributes('module-name')).toBe('group')
    expect(input.attributes('input-type')).toBe('group')
    expect(api.fetchForSchema).toHaveBeenCalledWith(
      expect.objectContaining({ properties: expect.any(Object) })
    )
  })

  it('still shows the form when fetching the data fails', async () => {
    api.fetchForSchema = vi.fn().mockRejectedValue(new Error('x'))
    const w = mountCmp({ schema: schema({ group: xField() }, ['group']) })
    await flushPromises()
    expect(w.text()).not.toContain('loading')
    expect(w.find('.stub-FlotoValueInput').exists()).toBe(true)
    expect(w.find('.stub-FlotoFormItem').attributes('rules')).toBe('required')
  })

  it('loads dependent trees, disabling the input until they arrive', async () => {
    let release
    api.getDependent = vi.fn(() => new Promise((r) => (release = r)))
    const w = mountCmp({
      schema: schema({
        dep: xField({ 'x-propKey': 'dependent_value', 'x-fieldId': 7 }),
      }),
    })
    await flushPromises()
    expect(api.getDependent).toHaveBeenCalledWith(7)
    release([{ id: 1 }])
    await flushPromises()
    const input = w.find('.stub-FlotoValueInput')
    expect(input.attributes('input-type')).toBe('dependent')
    expect(input.attributes('disabled')).toBe('false')
  })

  it('falls back to an empty tree when the dependent fetch fails', async () => {
    api.getDependent = vi.fn().mockRejectedValue(new Error('x'))
    const w = mountCmp({
      schema: schema({ dep: xField({ 'x-propKey': 'dependent_value', 'x-fieldId': 9 }) }),
    })
    await flushPromises()
    expect(w.find('.stub-FlotoValueInput').attributes('disabled')).toBe('false')
  })

  it('does not fetch a dependent tree for a non-positive field id', async () => {
    const w = mountCmp({
      schema: schema({ dep: xField({ 'x-propKey': 'dependent_value', 'x-fieldId': 0 }) }),
    })
    await flushPromises()
    expect(api.getDependent).not.toHaveBeenCalled()
    expect(w.find('.stub-FlotoValueInput').attributes('disabled')).toBe('true')
  })

  describe('matched values', () => {
    const matched = () =>
      mountCmp({
        schema: schema({
          group: xField({
            'x-matchedValues': [
              { id: 11, label: 'Network' },
              { id: 12, label: 'Network 2' },
            ],
          }),
        }),
      })

    it('pre-selects the top match and submits it', async () => {
      const w = matched()
      await flushPromises()
      expect(w.find('.stub-MRadioGroup').attributes('model-value')).toBe('11')
      expect(w.findAll('.stub-MRadio').length).toBe(3)
      expect(w.find('.stub-FlotoValueInput').exists()).toBe(false)
      submitForm(w)
      expect(ws.acceptElicitation).toHaveBeenCalledWith({ group: 11 })
    })

    it('switches the selected match', async () => {
      const w = matched()
      await flushPromises()
      await w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 12)
      submitForm(w)
      expect(ws.acceptElicitation).toHaveBeenCalledWith({ group: 12 })
    })

    it('reveals the full dropdown and clears the value on "none of these"', async () => {
      const w = matched()
      await flushPromises()
      await w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', '__none__')
      expect(w.find('.stub-MRadioGroup').attributes('model-value')).toBe('__none__')
      expect(w.find('.stub-FlotoValueInput').exists()).toBe(true)
      submitForm(w)
      expect(ws.acceptElicitation).toHaveBeenCalledWith({ group: null })
    })

    it('hides the dropdown again when a match is re-selected', async () => {
      const w = matched()
      await flushPromises()
      const group = w.findComponent({ name: 'MRadioGroup' })
      await group.vm.$emit('update:modelValue', '__none__')
      await group.vm.$emit('update:modelValue', 11)
      expect(w.find('.stub-FlotoValueInput').exists()).toBe(false)
    })
  })
})

describe('ElicitationMessage actions', () => {
  const simple = { schema: schema({ name: { type: 'string' } }, ['name']) }

  it('decline and cancel buttons call their websocket methods', async () => {
    const w = mountCmp(simple)
    await flushPromises()
    await button(w, 'decline').trigger('click')
    await button(w, 'cancel').trigger('click')
    expect(ws.declineElicitation).toHaveBeenCalledTimes(1)
    expect(ws.cancelElicitation).toHaveBeenCalledTimes(1)
    expect(ws.acceptElicitation).not.toHaveBeenCalled()
  })

  it('disables all actions and ignores submit once answered', async () => {
    ws.elicitationHistory.value = [{ id: 'r1', status: 'accepted' }]
    const w = mountCmp(simple)
    await flushPromises()
    for (const label of ['decline', 'cancel', 'accept']) {
      expect(button(w, label).attributes('disabled')).toBe('true')
    }
    expect(w.text()).toContain('response_sent')
    submitForm(w)
    await button(w, 'cancel').trigger('click')
    expect(ws.acceptElicitation).not.toHaveBeenCalled()
    expect(ws.cancelElicitation).not.toHaveBeenCalled()
  })

  it('keeps actions enabled for a pending history entry or one for another request', async () => {
    ws.elicitationHistory.value = [
      { id: 'r1', status: 'pending' },
      { id: 'other', status: 'accepted' },
    ]
    const w = mountCmp(simple)
    await flushPromises()
    expect(button(w, 'accept').attributes('disabled')).toBe('false')
    expect(w.text()).not.toContain('response_sent')
  })

  it('works when the store exposes no history', async () => {
    ws.elicitationHistory = undefined
    const w = mountCmp(simple)
    await flushPromises()
    submitForm(w)
    expect(ws.acceptElicitation).toHaveBeenCalled()
  })

  it('re-initialises the form when a new request replaces the old one', async () => {
    const w = mountCmp({ schema: schema({ a: { type: 'string', default: 'one' } }) })
    await flushPromises()
    await w.setProps({
      request: {
        id: 'r2',
        message: 'Next',
        schema: schema({ b: { type: 'string', default: 'two' } }),
      },
    })
    await flushPromises()
    submitForm(w)
    expect(ws.acceptElicitation).toHaveBeenCalledWith({ b: 'two' })
  })

  it('resets form data when the new request has no schema', async () => {
    const w = mountCmp(simple)
    await flushPromises()
    await w.setProps({ request: { id: 'r2', message: 'Sure?' } })
    expect(w.text()).toContain('confirm_action')
  })
})

describe('ElicitationMessage countdown', () => {
  it('shows the remaining time and ticks down each second', async () => {
    const w = mountCmp({ timeoutAt: Date.now() + 65000 })
    await flushPromises()
    expect(w.text()).toContain('1:05')
    vi.advanceTimersByTime(3000)
    await flushPromises()
    expect(w.text()).toContain('1:02')
    expect(ws.cancelElicitation).not.toHaveBeenCalled()
  })

  it('auto-cancels when the time runs out', async () => {
    const w = mountCmp({ timeoutAt: Date.now() + 5000 })
    await flushPromises()
    expect(ws.cancelElicitation).not.toHaveBeenCalled()
    vi.advanceTimersByTime(4000)
    await flushPromises()
    expect(ws.cancelElicitation).toHaveBeenCalled()
    w.unmount()
  })

  it('cancels immediately for a request that is already expired', async () => {
    mountCmp({ timeoutAt: Date.now() - 1000 })
    await flushPromises()
    expect(ws.cancelElicitation).toHaveBeenCalledTimes(1)
  })

  it('does not auto-cancel a request that was already answered', async () => {
    ws.elicitationHistory.value = [{ id: 'r1', status: 'declined' }]
    mountCmp({ timeoutAt: Date.now() - 1000 })
    await flushPromises()
    expect(ws.cancelElicitation).not.toHaveBeenCalled()
  })

  it('shows no timer without a timeout and stops ticking after unmount', async () => {
    const w = mountCmp({})
    await flushPromises()
    expect(w.find('.text-neutral-darker').exists()).toBe(false)
    const timed = mountCmp({ timeoutAt: Date.now() + 5000 })
    timed.unmount()
    vi.advanceTimersByTime(10000)
    expect(ws.cancelElicitation).not.toHaveBeenCalled()
  })
})
