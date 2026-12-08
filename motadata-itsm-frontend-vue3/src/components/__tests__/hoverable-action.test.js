import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HoverableAction from '@components/hoverable-action.vue'

describe('HoverableAction', () => {
  it('renders without errors', () => {
    const wrapper = mount(HoverableAction)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(HoverableAction, {
      slots: { default: '<button>Action</button>' },
    })
    expect(wrapper.text()).toContain('Action')
  })

  it('has item-action class', () => {
    const wrapper = mount(HoverableAction)
    expect(wrapper.find('.item-action').exists()).toBe(true)
  })

  it('does not have sticky-action class by default', () => {
    const wrapper = mount(HoverableAction)
    expect(wrapper.find('.item-action').classes()).not.toContain('sticky-action')
  })

  it('has sticky-action class when disabled is true', () => {
    const wrapper = mount(HoverableAction, {
      props: { disabled: true },
    })
    expect(wrapper.find('.item-action').classes()).toContain('sticky-action')
  })

  it('exposes stickAction and unStickAction via scoped slot', () => {
    let slotProps = null
    mount(HoverableAction, {
      slots: {
        default: (props) => {
          slotProps = props
          return 'content'
        },
      },
    })
    expect(typeof slotProps.stickAction).toBe('function')
    expect(typeof slotProps.unstickAction).toBe('function')
  })

  it('stickAction adds sticky-action class', async () => {
    let slotProps = null
    const wrapper = mount(HoverableAction, {
      slots: {
        default: (props) => {
          slotProps = props
          return 'content'
        },
      },
    })

    slotProps.stickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.item-action').classes()).toContain('sticky-action')
  })

  it('unStickAction removes sticky-action class', async () => {
    let slotProps = null
    const wrapper = mount(HoverableAction, {
      slots: {
        default: (props) => {
          slotProps = props
          return 'content'
        },
      },
    })

    slotProps.stickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.item-action').classes()).toContain('sticky-action')

    slotProps.unstickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.item-action').classes()).not.toContain('sticky-action')
  })
})
