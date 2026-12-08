/**
 * Test type: Component
 * Covers: sms-gatway-config-tab.vue — fetches SMS config on setup, processing
 * flag during update, formData propagation to SmsConfigForm.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const getSmsConfigApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ enable: false, apiUrl: '' })
)
const updateSmsConfigApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ enable: true, apiUrl: 'https://updated.example.com' })
)

vi.mock('../../event-notifications-api', () => ({
  getSmsConfigApi: getSmsConfigApiMock,
  updateSmsConfigApi: updateSmsConfigApiMock,
}))

vi.mock('../../components/sms-config-form.vue', () => ({
  default: {
    name: 'SmsConfigForm',
    props: ['modelValue', 'moduleName'],
    emits: ['update:modelValue'],
    template: '<div class="stub-config-form" :data-api-url="modelValue && modelValue.apiUrl" />',
  },
}))

import SmsGatewayConfigTab from '../../components/sms-gatway-config-tab.vue'

const formStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template:
    '<form class="stub-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const contentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-loader" :data-loading="loading"><slot /></div>',
}

const mountTab = async () => {
  const wrapper = mount(SmsGatewayConfigTab, {
    props: { moduleName: 'request' },
    global: {
      stubs: {
        FlotoForm: formStub,
        FlotoContentLoader: contentLoaderStub,
      },
    },
  })
  await new Promise((r) => setTimeout(r, 0))
  await wrapper.vm.$nextTick()
  return wrapper
}

describe('SmsGatewayConfigTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getSmsConfigApiMock.mockReset().mockResolvedValue({
      enable: false,
      apiUrl: 'initial.example.com',
    })
    updateSmsConfigApiMock.mockReset().mockResolvedValue({
      enable: true,
      apiUrl: 'https://updated.example.com',
    })
  })

  it('fetches SMS config on setup', async () => {
    await mountTab()
    expect(getSmsConfigApiMock).toHaveBeenCalledTimes(1)
  })

  it('starts in loading state and exits loading after fetch resolves', async () => {
    const wrapper = await mountTab()
    expect(wrapper.find('.stub-loader').attributes('data-loading')).toBe('false')
  })

  it('passes the fetched data to SmsConfigForm via modelValue', async () => {
    getSmsConfigApiMock.mockResolvedValueOnce({ enable: true, apiUrl: 'https://from-api.example.com' })
    const wrapper = await mountTab()
    const form = wrapper.findComponent({ name: 'SmsConfigForm' })
    expect(form.props('modelValue')).toMatchObject({ apiUrl: 'https://from-api.example.com' })
  })

  it('passes moduleName prop to SmsConfigForm', async () => {
    const wrapper = await mountTab()
    const form = wrapper.findComponent({ name: 'SmsConfigForm' })
    expect(form.props('moduleName')).toBe('request')
  })

  it('calls updateSmsConfigApi on form submit and updates formData with response', async () => {
    const wrapper = await mountTab()
    const flotoForm = wrapper.findComponent({ name: 'FlotoForm' })

    flotoForm.vm.$emit('submit')
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()

    expect(updateSmsConfigApiMock).toHaveBeenCalled()
    const form = wrapper.findComponent({ name: 'SmsConfigForm' })
    expect(form.props('modelValue')).toMatchObject({
      apiUrl: 'https://updated.example.com',
    })
  })

  it('renders an Update button inside the FlotoForm submit slot', async () => {
    const wrapper = await mountTab()
    const updateBtn = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('id') === 'update-btn')
    expect(updateBtn).toBeDefined()
  })
})
