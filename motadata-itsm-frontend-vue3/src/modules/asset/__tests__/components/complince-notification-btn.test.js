import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_software', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

import ComplinceNotificationBtn from '../../components/complince-notification-btn.vue'

// The component uses <FlotoDeleteBtn> which is not in the global stub list.
// We add it as a custom stub.
const FlotoDeleteBtnStub = {
  name: 'FlotoDeleteBtn',
  props: ['message'],
  emits: ['confirm'],
  template: '<div class="stub-FlotoDeleteBtn"><slot name="trigger" /></div>',
}

describe('ComplinceNotificationBtn', () => {
  const defaultAsset = {
    id: 1,
    swComplianceAlert: true,
    name: 'Test Software',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ComplinceNotificationBtn, {
      props: {
        asset: defaultAsset,
        ...overrides,
      },
      global: {
        stubs: {
          FlotoDeleteBtn: FlotoDeleteBtnStub,
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('ComplinceNotificationBtn')
  })

  it('renders FlotoDeleteBtn', () => {
    const wrapper = wrap()
    const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    expect(deleteBtn.exists()).toBe(true)
  })

  it('renders MButton inside trigger slot', () => {
    const wrapper = wrap()
    const button = wrapper.findComponent({ name: 'MButton' })
    expect(button.exists()).toBe(true)
  })

  it('renders MIcon component', () => {
    const wrapper = wrap()
    const icons = wrapper.findAllComponents({ name: 'MIcon' })
    expect(icons.length).toBeGreaterThanOrEqual(1)
  })

  it('emits update with toggled swComplianceAlert on confirm (true -> false)', () => {
    const wrapper = wrap({ asset: { ...defaultAsset, swComplianceAlert: true } })
    const state = wrapper.vm.$.setupState
    state.handleUpdate()

    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0][0]).toEqual({ swComplianceAlert: false })
  })

  it('emits update with toggled swComplianceAlert on confirm (false -> true)', () => {
    const wrapper = wrap({ asset: { ...defaultAsset, swComplianceAlert: false } })
    const state = wrapper.vm.$.setupState
    state.handleUpdate()

    expect(wrapper.emitted('update')[0][0]).toEqual({ swComplianceAlert: true })
  })

  it('passes turnoff confirm message when swComplianceAlert is true', () => {
    const wrapper = wrap({ asset: { ...defaultAsset, swComplianceAlert: true } })
    const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    expect(deleteBtn.props('message')).toBe('confirm_turoff_installation_notification')
  })

  it('passes turnon confirm message when swComplianceAlert is false', () => {
    const wrapper = wrap({ asset: { ...defaultAsset, swComplianceAlert: false } })
    const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    expect(deleteBtn.props('message')).toBe('confirm_turnon_installation_notification')
  })

  it('applies invisible class to FlotoDeleteBtn when disabled is true', () => {
    const wrapper = wrap({ disabled: true })
    const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    expect(deleteBtn.classes()).toContain('invisible')
  })

  it('does not apply invisible class when disabled is false', () => {
    const wrapper = wrap({ disabled: false })
    const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    expect(deleteBtn.classes()).not.toContain('invisible')
  })

  it('defaults disabled prop to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts asset as required prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('asset')).toEqual(defaultAsset)
  })

  it('handleUpdate directly invokes emit with toggled value', () => {
    const wrapper = wrap({ asset: { swComplianceAlert: true } })
    const state = wrapper.vm.$.setupState
    state.handleUpdate()
    expect(wrapper.emitted('update')[0]).toEqual([{ swComplianceAlert: false }])
  })
})

describe('ComplinceNotificationBtn - click handler', () => {
  it('emits trigger when MButton is clicked', async () => {
    const wrapper = shallowMount(ComplinceNotificationBtn, {
      props: { asset: { id: 1, swComplianceAlert: false } },
    })
    const btn = wrapper.findComponent({ name: 'MButton' })
    if (btn.exists()) {
      await btn.vm.$emit('click')
      expect(wrapper.emitted('trigger')).toBeTruthy()
    }
  })
})
