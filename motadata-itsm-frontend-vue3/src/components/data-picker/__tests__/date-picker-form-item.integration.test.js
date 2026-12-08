import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, ref } from 'vue'
import Moment from 'moment-timezone'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    user: ref({ timezone: 'UTC', timeFormat: 'HH:mm', dateFormat: 'DD/MM/YYYY' }),
  })),
}))

vi.mock('@/state/organization', () => ({
  useOrganizationComputed: vi.fn(() => ({
    organization: ref({ timeFormat: 'HH:mm', dateFormat: 'DD/MM/YYYY' }),
  })),
}))

vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'test-id') }))

// t() fills {format} so the tests see which format the picker passes.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p?.format ? `${k}: ${p.format}` : k),
    tc: (k) => k,
    __t: (k) => k,
  }),
}))

import MDatePicker from '@ui/components/Datepicker/Datepicker.vue'
import FormItem from '@/components/_base-form-item.vue'
import DatePicker from '../_base-date-picker.vue'

const INVALID_MESSAGE = 'invalid_date_input: DD/MM/YYYY HH:mm'

// Real vee-validate Field + real FlotoFormItem + real FlotoDatePicker + real MDatePicker:
// the only stubs left are the global MFormItem/MIcon shells from the test setup.
const Harness = defineComponent({
  components: { FlotoFormItem: FormItem, FlotoDatePicker: DatePicker },
  props: { mode: { type: String, default: 'aggressive' } },
  setup() {
    const value = ref(undefined)
    return { value }
  },
  template: `
    <FlotoFormItem v-model="value" label="Due" :mode="mode">
      <FlotoDatePicker v-model="value" />
    </FlotoFormItem>
  `,
})

// The test setup stubs MDatePicker globally; handing it the real component swaps the stub out.
const mountHarness = (props = {}) =>
  mount(Harness, {
    props,
    attachTo: document.body,
    global: {
      stubs: { FlotoFormItem: false, FlotoDatePicker: false, MDatePicker },
    },
  })

const typeAndPress = async (input, text, key) => {
  await input.setValue(text)
  await input.trigger('keydown', { key })
  await flushPromises()
}

const formError = (wrapper) => wrapper.findComponent({ name: 'MFormItem' }).attributes('error')

describe('FlotoDatePicker typed entry inside FlotoFormItem', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    wrapper?.unmount()
  })

  it('renders a writable input', () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')
    expect(input.exists()).toBe(true)
    expect(input.attributes('readonly')).toBeUndefined()
  })

  it('keeps unparseable text visible, flags it and leaves the model untouched', async () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')

    await typeAndPress(input, '31/02/2026 10:00', 'Enter')

    expect(wrapper.vm.value).toBeUndefined()
    expect(input.element.value).toBe('31/02/2026 10:00')
    expect(wrapper.find('.mx-datepicker--invalid').exists()).toBe(true)
    expect(formError(wrapper)).toBe(INVALID_MESSAGE)
  })

  it('commits sloppy but unambiguous text in the configured format', async () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')

    await typeAndPress(input, '2/11/26 9:05', 'Enter')

    expect(Moment.tz(wrapper.vm.value, 'UTC').format('YYYY-MM-DD HH:mm')).toBe('2026-11-02 09:05')
    expect(input.element.value).toBe('02/11/2026 09:05')
    expect(wrapper.find('.mx-datepicker--invalid').exists()).toBe(false)
    expect(formError(wrapper) || '').toBe('')
  })

  it('commits on blur as well as Enter', async () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')

    await input.setValue('05/11/2026 08:00')
    await input.trigger('blur')
    await flushPromises()

    expect(Moment.tz(wrapper.vm.value, 'UTC').format('YYYY-MM-DD HH:mm')).toBe('2026-11-05 08:00')
  })

  it('Escape discards invalid text and clears the message', async () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')

    await typeAndPress(input, 'tomorrow', 'Enter')
    expect(formError(wrapper)).toBe(INVALID_MESSAGE)

    await input.trigger('keydown', { key: 'Escape' })
    await flushPromises()

    expect(input.element.value).toBe('')
    expect(wrapper.find('.mx-datepicker--invalid').exists()).toBe(false)
    expect(formError(wrapper) || '').not.toBe(INVALID_MESSAGE)
  })

  it('Tab with invalid text keeps the text and the message', async () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')

    await typeAndPress(input, '99/99/9999', 'Tab')

    expect(wrapper.vm.value).toBeUndefined()
    expect(input.element.value).toBe('99/99/9999')
    expect(formError(wrapper)).toBe(INVALID_MESSAGE)
  })

  it('a later valid entry replaces the invalid state', async () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')

    await typeAndPress(input, 'garbage', 'Enter')
    await typeAndPress(input, '10/11/2026 12:30', 'Enter')

    expect(Moment.tz(wrapper.vm.value, 'UTC').format('YYYY-MM-DD HH:mm')).toBe('2026-11-10 12:30')
    expect(wrapper.find('.mx-datepicker--invalid').exists()).toBe(false)
    expect(formError(wrapper) || '').toBe('')
  })

  it('clears the message after a valid entry even when the form item validates lazily', async () => {
    wrapper = mountHarness({ mode: 'lazy' })
    const input = wrapper.find('input.mx-input')

    await typeAndPress(input, 'garbage', 'Enter')
    expect(formError(wrapper)).toBe(INVALID_MESSAGE)

    await typeAndPress(input, '10/11/2026 12:30', 'Enter')

    expect(Moment.tz(wrapper.vm.value, 'UTC').format('YYYY-MM-DD HH:mm')).toBe('2026-11-10 12:30')
    expect(formError(wrapper) || '').toBe('')
  })

  it('empty text clears the value', async () => {
    wrapper = mountHarness()
    const input = wrapper.find('input.mx-input')

    await typeAndPress(input, '10/11/2026 12:30', 'Enter')
    expect(wrapper.vm.value).toBeTruthy()

    await typeAndPress(input, '', 'Enter')
    expect(wrapper.vm.value).toBe(0)
  })
})
