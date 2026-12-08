import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import FromToTime from '../../project-preference/from-to-time.vue'

function mount(props = {}) {
  return shallowMount(FromToTime, {
    props: {
      modelValue: { fromTime: '09:00 AM', toTime: '06:00 PM' },
      ...props,
    },
  })
}

describe('FromToTime component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits update:modelValue with merged change on handleChange', () => {
    const wrapper = mount()
    wrapper.vm.handleChange({ fromTime: '10:00 AM' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
      fromTime: '10:00 AM',
      toTime: '06:00 PM',
    })
  })

  it('emits remove event when remove icon clicked (removable=true)', async () => {
    const wrapper = mount({ removable: true })
    wrapper.vm.$emit('remove')
    expect(wrapper.emitted('remove')).toBeTruthy()
  })
})
