import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../app-instance-container/app-instance-list.vue', () => ({
  default: { name: 'AppInstanceList', template: '<div />', props: ['resourceId', 'resource'] },
}))

import AppConfigurationForm from '../app-configuration-form.vue'

describe('AppConfigurationForm', () => {
  const defaultProps = {
    formData: { id: 5, name: 'App', dynamicProperties: [] },
    resetForm: vi.fn(),
  }

  it('renders without errors', () => {
    expect(shallowMount(AppConfigurationForm, { props: defaultProps }).exists()).toBe(true)
  })

  it('renders AppInstanceList', () => {
    const wrapper = shallowMount(AppConfigurationForm, { props: defaultProps })
    expect(wrapper.html()).toContain('app-instance-list-stub')
  })
})
