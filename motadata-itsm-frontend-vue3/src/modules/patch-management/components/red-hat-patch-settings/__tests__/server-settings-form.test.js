/**
 * @testType Component
 * @covers src/modules/patch-management/components/red-hat-patch-settings/server-settings-form.vue
 * @description Tests prop bindings, v-model wiring for password/hour/proxy-server inputs, and form field rendering for the ServerSettingsForm component.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { bindingStub, bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
  }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({}),
}))
vi.mock('@components/password-input.vue', () =>
  bindingStub('PasswordInput', ['modelValue', 'label', 'rules'])
)
vi.mock('@components/schedule/hour-input.vue', () =>
  bindingStub('HourInput', ['modelValue'])
)
vi.mock('@components/data-picker/proxy-server-picker.vue', () =>
  bindingStub('ProxyServerPicker', ['modelValue', 'asInput', 'searchable'])
)

vi.mock('../../../api/agent-nomination-api', () => ({
  getAgentsApi: vi.fn().mockResolvedValue([{ text: 'Agent1', key: 1 }]),
}))

import ServerSettingsForm from '../server-settings-form.vue'

describe('ServerSettingsForm Component', () => {
  const createWrapper = (formData = {}) =>
    shallowMount(ServerSettingsForm, {
      props: {
        formData: {
          url: '',
          userName: '',
          password: '',
          enableSchedule: false,
          recurringStartHour: null,
          proxyConfigId: null,
          endpointId: null,
          ...formData,
        },
      },
    })

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = createWrapper({ url: 'http://test' })
    expect(wrapper.props('formData').url).toBe('http://test')
  })

  it('fetches agent options on created', async () => {
    createWrapper()
    const { getAgentsApi } = await import('../../../api/agent-nomination-api')
    expect(getAgentsApi).toHaveBeenCalled()
  })

  describe('template binding keys', () => {
    const formData = {
      url: 'http://satellite.example.com',
      userName: 'admin',
      password: 'secret123',
      enableSchedule: true,
      recurringStartHour: 3,
      proxyConfigId: 42,
      endpointId: 7,
    }

    const mountForBindings = () =>
      mount(ServerSettingsForm, {
        props: { formData: { ...formData } },
        global: {
          stubs: {
            MSwitch: bindingStubComponent('MSwitch', ['checked']),
            FlotoDropdownPicker: bindingStubComponent('FlotoDropdownPicker', ['modelValue']),
          },
        },
      })

    it('binds formData.password to PasswordInput', () => {
      expectBound(mountForBindings(), 'PasswordInput', 'modelValue', 'secret123')
    })

    it('binds formData.enableSchedule to MSwitch', () => {
      expectBound(mountForBindings(), 'MSwitch', 'checked', true)
    })

    it('binds formData.recurringStartHour to HourInput', () => {
      expectBound(mountForBindings(), 'HourInput', 'modelValue', 3)
    })

    it('binds formData.proxyConfigId to ProxyServerPicker', () => {
      expectBound(mountForBindings(), 'ProxyServerPicker', 'modelValue', 42)
    })

    it('binds formData.endpointId to FlotoDropdownPicker', () => {
      expectBound(mountForBindings(), 'FlotoDropdownPicker', 'modelValue', 7)
    })
  })
})
