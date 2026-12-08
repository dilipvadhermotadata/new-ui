import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('cronstrue', () => ({
  default: {
    toString: vi.fn((expr) => {
      if (expr === 'invalid') throw new Error('Invalid cron')
      return `Every day at ${expr}`
    }),
  },
}))

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({
    backgroundColor: '#fff3cd',
    color: '#856404',
  })),
  colors: {
    warning: '#faad14',
  },
}))

const mockTheme = ref('light')
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    theme: mockTheme,
  })),
}))

import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'
import { mount } from '@vue/test-utils'
import CronInput from '../../schedule/cron-input.vue'

describe('CronInput', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(CronInput, {
      props: {
        modelValue: { cron: '' },
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockTheme.value = 'light'
  })

  describe('rendering', () => {
    it('should render the component', () => {
      wrapper = createWrapper()
      expect(wrapper.exists()).toBe(true)
    })

    it('should render with cron-input-container class', () => {
      wrapper = createWrapper()
      expect(wrapper.find('.cron-input-container').exists()).toBe(true)
    })

    it('should render FlotoFormItem with required rule', () => {
      wrapper = createWrapper()
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.exists()).toBe(true)
      expect(formItem.attributes('rules')).toBe('required')
    })

    it('should render FlotoFormItem with cron label', () => {
      wrapper = createWrapper()
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.attributes('label')).toBe('cron')
    })
  })

  describe('cron description', () => {
    it('should NOT show description div when cron is empty', () => {
      wrapper = createWrapper({ modelValue: { cron: '' } })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.exists()).toBe(false)
    })

    it('should NOT show description div when cron is undefined', () => {
      wrapper = createWrapper({ modelValue: {} })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.exists()).toBe(false)
    })

    it('should show description div when cron has a value', () => {
      wrapper = createWrapper({ modelValue: { cron: '0 0 * * *' } })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.exists()).toBe(true)
    })

    it('should display cronstrue description for valid cron', () => {
      wrapper = createWrapper({ modelValue: { cron: '0 0 * * *' } })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.text()).toContain('Every day at 0 0 * * *')
    })

    it('should display "Invalid cron expression" for invalid cron', () => {
      wrapper = createWrapper({ modelValue: { cron: 'invalid' } })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.text()).toContain('Invalid cron expression')
    })

    it('should render MIcon info-circle in description', () => {
      wrapper = createWrapper({ modelValue: { cron: '0 0 * * *' } })
      const icon = wrapper.findComponent({ name: 'MIcon' })
      expect(icon.exists()).toBe(true)
    })
  })

  describe('styling', () => {
    it('should apply warning tag style when cron has value', () => {
      wrapper = createWrapper({ modelValue: { cron: '0 0 * * *' } })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      const style = descDiv.attributes('style')
      expect(style).toContain('background-color')
    })

    it('should not apply style when cron is empty', () => {
      wrapper = createWrapper({ modelValue: { cron: '' } })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.exists()).toBe(false)
    })
  })

  describe('props', () => {
    it('should accept modelValue prop', () => {
      const modelValue = { cron: '*/5 * * * *' }
      wrapper = createWrapper({ modelValue })
      expect(wrapper.props('modelValue')).toEqual(modelValue)
    })

    it('should use default modelValue when not provided', () => {
      wrapper = shallowMount(CronInput)
      expect(wrapper.props('modelValue')).toEqual({ cron: '' })
    })

    it('should handle null modelValue gracefully', () => {
      wrapper = createWrapper({ modelValue: null })
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('schedule computed', () => {
    it('should return modelValue from props via getter', () => {
      const modelValue = { cron: '0 12 * * *' }
      wrapper = createWrapper({ modelValue })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.text()).toContain('Every day at 0 12 * * *')
    })

    it('should fallback to empty cron object when modelValue is falsy', () => {
      wrapper = createWrapper({ modelValue: null })
      const descDiv = wrapper.find('.p-2.rounded.flex')
      expect(descDiv.exists()).toBe(false)
    })

    it('should emit update:modelValue when schedule setter is called', async () => {
      wrapper = createWrapper({ modelValue: { cron: '0 0 * * *' } })
      const newValue = { cron: '*/5 * * * *' }
      wrapper.vm.schedule = newValue
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([newValue])
    })
  })

  describe('template binding keys', () => {
    it('binds schedule.cron (v-model) to FlotoFormItem modelValue', () => {
      const w = mount(CronInput, {
        props: { modelValue: { cron: '0 0 * * *' } },
        global: {
          stubs: {
            FlotoFormItem: bindingStubComponent('FlotoFormItem', ['modelValue']),
          },
        },
      })
      expectBound(w, 'FlotoFormItem', 'modelValue', '0 0 * * *')
    })
  })
})
