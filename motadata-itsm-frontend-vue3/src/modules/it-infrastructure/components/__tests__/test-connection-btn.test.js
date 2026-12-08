import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('../../it-infrastructure-api', () => ({
  testOutgoingEmailConfigApi: vi.fn(() => Promise.resolve()),
  testIncomingEmailConfigApi: vi.fn(() => Promise.resolve()),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import TestConnectionBtn from '../test-connection-btn.vue'
import { testOutgoingEmailConfigApi, testIncomingEmailConfigApi } from '../../it-infrastructure-api'

const defaultItem = { id: 42 }

describe('TestConnectionBtn', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows MPopover when isOutgoingEmailTestConnection is true', () => {
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: true },
    })
    expect(wrapper.vm.isOutgoingEmailTestConnection).toBe(true)
  })

  it('calls testIncomingEmailConfigApi with item id', async () => {
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: false },
    })
    await wrapper.vm.testIncomingEmailConnection()
    await flushPromises()
    expect(testIncomingEmailConfigApi).toHaveBeenCalledWith({ id: 42 })
  })

  it('calls testOutgoingEmailConfigApi with item id and mailAddress', async () => {
    const popoverStub = {
      template: '<div><slot /></div>',
      setup() {
        return { hide: vi.fn() }
      },
    }
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: true },
      global: { stubs: { MPopover: popoverStub } },
    })
    wrapper.vm.formData.mailAddress = 'test@example.com'
    await wrapper.vm.testOutgoingEmailConnection()
    await flushPromises()
    expect(testOutgoingEmailConfigApi).toHaveBeenCalledWith({
      id: 42,
      mailAddress: 'test@example.com',
    })
  })

  it('emits hide event from hideMenu', () => {
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem },
    })
    wrapper.vm.hideMenu()
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('hideMenu sets popoverOpen to false so cancel button closes the popover', () => {
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: true },
    })
    wrapper.vm.popoverOpen = true
    wrapper.vm.hideMenu()
    expect(wrapper.vm.popoverOpen).toBe(false)
  })

  it('testOutgoingEmailConnection closes popover after completion', async () => {
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: true },
    })
    wrapper.vm.popoverOpen = true
    wrapper.vm.formData.mailAddress = 'test@example.com'
    await wrapper.vm.testOutgoingEmailConnection()
    await flushPromises()
    expect(wrapper.vm.popoverOpen).toBe(false)
  })

  it('emits test-result with resolved data for incoming success', async () => {
    const response = { state: 'SUCCESS' }
    testIncomingEmailConfigApi.mockResolvedValueOnce(response)
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: false },
    })
    await wrapper.vm.testIncomingEmailConnection()
    await flushPromises()
    expect(wrapper.emitted('test-result')).toBeTruthy()
    expect(wrapper.emitted('test-result')[0][0]).toBe(response)
  })

  it('emits test-result with rejected payload for incoming failure', async () => {
    const failure = { state: 'FAILED', errorCode: 'X' }
    testIncomingEmailConfigApi.mockRejectedValueOnce(failure)
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: false },
    })
    await wrapper.vm.testIncomingEmailConnection()
    await flushPromises()
    expect(wrapper.emitted('test-result')).toBeTruthy()
    expect(wrapper.emitted('test-result')[0][0]).toBe(failure)
  })

  it('emits test-result with resolved data for outgoing success', async () => {
    const response = { state: 'SUCCESS' }
    testOutgoingEmailConfigApi.mockResolvedValueOnce(response)
    const popoverStub = {
      template: '<div><slot /></div>',
      setup() {
        return { hide: vi.fn() }
      },
    }
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: true },
      global: { stubs: { MPopover: popoverStub } },
    })
    wrapper.vm.formData.mailAddress = 'ok@b.com'
    await wrapper.vm.testOutgoingEmailConnection()
    await flushPromises()
    expect(wrapper.emitted('test-result')).toBeTruthy()
    expect(wrapper.emitted('test-result')[0][0]).toBe(response)
  })

  it('emits test-result with rejected payload for outgoing failure', async () => {
    const failure = { state: 'FAILED' }
    testOutgoingEmailConfigApi.mockRejectedValueOnce(failure)
    const popoverStub = {
      template: '<div><slot /></div>',
      setup() {
        return { hide: vi.fn() }
      },
    }
    const wrapper = shallowMount(TestConnectionBtn, {
      props: { item: defaultItem, isOutgoingEmailTestConnection: true },
      global: { stubs: { MPopover: popoverStub } },
    })
    wrapper.vm.formData.mailAddress = 'fail@b.com'
    await wrapper.vm.testOutgoingEmailConnection()
    await flushPromises()
    expect(wrapper.emitted('test-result')).toBeTruthy()
    expect(wrapper.emitted('test-result')[0][0]).toBe(failure)
  })
})
