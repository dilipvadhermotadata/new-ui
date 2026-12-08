import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import MPopper from '../_base-popper.vue'

vi.mock('ant-design-vue', () => ({
  Popover: {
    name: 'APopover',
    template: '<div class="mock-popover"><slot /><slot name="content" /></div>',
    props: ['open', 'trigger', 'placement', 'disabled', 'overlayClassName', 'autoAdjustOverflow', 'getPopupContainer'],
  },
}))

describe('MPopper', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, slots = {}) =>
    shallowMount(MPopper, {
      props,
      slots,
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('open')).toBe(false)
    expect(wrapper.props('controlled')).toBe(false)
    expect(wrapper.props('trigger')).toBe('click')
    expect(wrapper.props('placement')).toBe('auto')
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('autoAdjustOverflow')).toBe(true)
  })

  it('state computed uses props.open when controlled is true', () => {
    const wrapper = factory({ controlled: true, open: true })
    expect(wrapper.vm.state).toBe(true)
  })

  it('state computed uses isVisible when controlled is false', () => {
    const wrapper = factory({ controlled: false, open: true })
    // When not controlled, state uses isVisible which defaults to false
    expect(wrapper.vm.state).toBe(false)
  })

  it('handleOpenChange updates isVisible in uncontrolled mode', () => {
    const wrapper = factory({ controlled: false })
    expect(wrapper.vm.state).toBe(false)

    wrapper.vm.handleOpenChange(true)
    expect(wrapper.vm.state).toBe(true)
  })

  it('handleOpenChange does not update isVisible in controlled mode', () => {
    const wrapper = factory({ controlled: true, open: false })
    wrapper.vm.handleOpenChange(true)
    // state still follows props.open in controlled mode
    expect(wrapper.vm.state).toBe(false)
  })

  it('handleOpenChange emits show when nextOpen is true', () => {
    const wrapper = factory()
    wrapper.vm.handleOpenChange(true)
    expect(wrapper.emitted('show')).toBeTruthy()
    expect(wrapper.emitted('show')).toHaveLength(1)
  })

  it('handleOpenChange emits hide when nextOpen is false', () => {
    const wrapper = factory()
    wrapper.vm.handleOpenChange(false)
    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('watch syncs isVisible with props.open in controlled mode', async () => {
    const wrapper = factory({ controlled: true, open: false })
    expect(wrapper.vm.state).toBe(false)

    await wrapper.setProps({ open: true })
    expect(wrapper.vm.state).toBe(true)
  })

  it('watch does not sync isVisible when not controlled', async () => {
    const wrapper = factory({ controlled: false, open: false })
    await wrapper.setProps({ open: true })
    // isVisible remains false since not controlled
    expect(wrapper.vm.state).toBe(false)
  })

  it('renders trigger slot', () => {
    const wrapper = factory({}, { trigger: '<button>Click me</button>' })
    expect(wrapper.text()).toContain('Click me')
  })

  it('wraps content inside APopover stub', () => {
    const wrapper = factory({}, { default: '<div>Popover Content</div>' })
    // With shallowMount, APopover is stubbed so named slots don't render through.
    // Verify the APopover stub is present and receives the correct open prop.
    const popoverStub = wrapper.find('a-popover-stub')
    expect(popoverStub.exists()).toBe(true)
    expect(popoverStub.attributes('open')).toBe('false')
  })
})
