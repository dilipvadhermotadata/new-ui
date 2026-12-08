import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoLink from '../_base-app-link.vue'

const mockPush = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

describe('FlotoLink', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(FlotoLink, {
      props,
      global: {
        stubs: {
          RouterLink: {
            name: 'RouterLink',
            template: '<a class="router-link-stub"><slot /></a>',
            props: ['to'],
          },
        },
      },
      ...opts,
    })

  it('renders RouterLink by default (not asButton)', () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home' },
    })
    expect(wrapper.find('.router-link-stub').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('renders MButton when asButton=true', () => {
    const wrapper = factory({ asButton: true }, {
      attrs: { to: '/home' },
    })
    expect(wrapper.find('.router-link-stub').exists()).toBe(false)
    // MButton is globally stubbed as stub-MButton
    expect(wrapper.find('.stub-MButton').exists()).toBe(true)
  })

  it('filteredAttrs adds aria-disabled when disabled is true', () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home', disabled: true },
    })
    const link = wrapper.find('.router-link-stub')
    expect(link.attributes('aria-disabled')).toBe('true')
  })

  it('filteredAttrs removes disabled attr', () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home', disabled: true },
    })
    const link = wrapper.find('.router-link-stub')
    expect(link.attributes('disabled')).toBeUndefined()
  })

  it('filteredAttrs adds rel=noopener noreferrer for target=_blank', () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home', target: '_blank' },
    })
    const link = wrapper.find('.router-link-stub')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
  })

  it('filteredAttrs does not override existing rel for target=_blank', () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home', target: '_blank', rel: 'custom' },
    })
    const link = wrapper.find('.router-link-stub')
    expect(link.attributes('rel')).toBe('custom')
  })

  it('onLinkClick prevents default when disabled', async () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home', disabled: true },
    })
    const link = wrapper.find('.router-link-stub')
    const event = new Event('click', { cancelable: true })
    const preventSpy = vi.spyOn(event, 'preventDefault')
    const stopSpy = vi.spyOn(event, 'stopPropagation')

    // Trigger click with a real event
    await link.trigger('click')

    // The component's onLinkClick is bound to the RouterLink stub
    // Since we use a stub, we test the behavior through the component's method
    // Let's call onLinkClick directly
    const clickEvent = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    wrapper.vm.onLinkClick(clickEvent)
    expect(clickEvent.preventDefault).toHaveBeenCalled()
    expect(clickEvent.stopPropagation).toHaveBeenCalled()
  })

  it('onLinkClick does not prevent default when not disabled', () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home' },
    })
    const clickEvent = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    wrapper.vm.onLinkClick(clickEvent)
    expect(clickEvent.preventDefault).not.toHaveBeenCalled()
    expect(clickEvent.stopPropagation).not.toHaveBeenCalled()
  })

  it('handleClick calls router.push when not disabled', () => {
    const wrapper = factory({ asButton: true }, {
      attrs: { to: '/dashboard' },
    })
    wrapper.vm.handleClick()
    expect(mockPush).toHaveBeenCalledWith('/dashboard')
  })

  it('handleClick does nothing when disabled', () => {
    const wrapper = factory({ asButton: true }, {
      attrs: { to: '/dashboard', disabled: true },
    })
    wrapper.vm.handleClick()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('handleClick does nothing when disabled is string "true"', () => {
    const wrapper = factory({ asButton: true }, {
      attrs: { to: '/dashboard', disabled: 'true' },
    })
    wrapper.vm.handleClick()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('renders slot content', () => {
    const wrapper = factory({ asButton: false }, {
      attrs: { to: '/home' },
      slots: { default: 'Link Text' },
    })
    expect(wrapper.text()).toContain('Link Text')
  })
})
