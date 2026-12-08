import { describe, it, expect, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: vi.fn(() => null) },
  }),
}))

vi.mock('@modules/users/users-api', () => ({
  getGlobalUserApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@ant-design/icons-vue', () => ({
  UserOutlined: { name: 'UserOutlined', template: '<span />' },
}))

import FlotoUserAvatar from '../_base-user-avatar.vue'

describe('FlotoUserAvatar', () => {
  const factory = (props = {}) => {
    return shallowMount(FlotoUserAvatar, { props })
  }

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MAvatar component', () => {
    const wrapper = factory()
    const avatar = wrapper.findComponent({ name: 'MAvatar' })
    expect(avatar.exists()).toBe(true)
  })

  it('passes size prop to MAvatar', () => {
    const wrapper = factory({ size: 32 })
    const avatar = wrapper.findComponent({ name: 'MAvatar' })
    expect(avatar.attributes('size')).toBe('32')
  })

  it('passes avatar prop as src to MAvatar', () => {
    const wrapper = factory({ avatar: 'http://example.com/avatar.png' })
    const avatar = wrapper.findComponent({ name: 'MAvatar' })
    expect(avatar.attributes('src')).toBe('http://example.com/avatar.png')
  })

  it('shows tooltip when showTooltip is true', () => {
    const wrapper = factory({ showTooltip: true })
    const tooltip = wrapper.findComponent({ name: 'MTooltip' })
    expect(tooltip.exists()).toBe(true)
  })

  it('does not show tooltip when showTooltip is false', () => {
    const wrapper = factory({ showTooltip: false })
    const tooltip = wrapper.findComponent({ name: 'MTooltip' })
    expect(tooltip.exists()).toBe(false)
  })

  it('shows online status dot when showOnlineStatus is true', () => {
    const wrapper = factory({ showOnlineStatus: true })
    const dot = wrapper.find('.chat-status')
    expect(dot.exists()).toBe(true)
  })

  it('does not show online status dot when showOnlineStatus is false', () => {
    const wrapper = factory({ showOnlineStatus: false })
    const dot = wrapper.find('.chat-status')
    expect(dot.exists()).toBe(false)
  })
})
// Bug 50370 — the overflow "+N" badge rendered as an empty grey square.
//
// Two layers conspired. ui/components/Avatar/Avatar.vue declared `#icon`
// unconditionally, so a-avatar always saw a truthy slots.icon; and this
// component passed `#icon` unconditionally too, ignoring its own `icon` prop.
// Ant renders icon INSTEAD of default-slot children
// (ant-design-vue/es/avatar/Avatar.js:167), so the count text was discarded.
//
// These tests mount the REAL MAvatar and the REAL a-avatar. Stubbing MAvatar
// is what let the original suite stay green while the product was broken.
import MAvatar from '@ui/components/Avatar/Avatar.vue'

describe('FlotoUserAvatar icon slot precedence (Bug 50370)', () => {
  const mountReal = (props = {}, slots = {}) =>
    mount(FlotoUserAvatar, {
      props,
      slots,
      global: {
        components: { MAvatar },
        stubs: {
          MAvatar,
          // the global MTooltip stub drops the trigger slot, which holds the avatar
          MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /></div>' },
        },
      },
    })

  it('renders the default slot when icon is empty', () => {
    const wrapper = mountReal({ icon: '' }, { default: '<span>+6</span>' })
    expect(wrapper.text()).toContain('+6')
    expect(wrapper.find('.ant-avatar-string').exists()).toBe(true)
  })

  it('does not apply the icon class when icon is empty', () => {
    const wrapper = mountReal({ icon: '' }, { default: '<span>+6</span>' })
    expect(wrapper.find('.ant-avatar').classes()).not.toContain('ant-avatar-icon')
  })

  it('renders the user icon by default, suppressing slot content', () => {
    const wrapper = mountReal({}, { default: '<span>+6</span>' })
    expect(wrapper.find('.ant-avatar').classes()).toContain('ant-avatar-icon')
    expect(wrapper.text()).not.toContain('+6')
  })

  it('renders the user icon when icon is explicitly passed', () => {
    const wrapper = mountReal({ icon: 'user' })
    expect(wrapper.find('.ant-avatar').classes()).toContain('ant-avatar-icon')
  })

  it('honours an empty icon inside the tooltip branch too', () => {
    const wrapper = mountReal({ icon: '', showTooltip: true }, { default: '<span>+6</span>' })
    expect(wrapper.text()).toContain('+6')
    expect(wrapper.find('.ant-avatar').classes()).not.toContain('ant-avatar-icon')
  })
})

describe('FlotoUserAvatar user resolution', () => {
  const mountWith = async (props, technicianFn, apiImpl) => {
    vi.resetModules()
    vi.doMock('@state/technician/helpers', () => ({
      useTechnicianComputed: () => ({ technician: { value: technicianFn } }),
    }))
    const api = await import('@modules/users/users-api')
    if (apiImpl) api.getGlobalUserApi.mockImplementation(apiImpl)
    const { default: Comp } = await import('../_base-user-avatar.vue')
    api.getGlobalUserApi.mockClear()
    const stubs = { MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' } }
    return { wrapper: shallowMount(Comp, { props, global: { stubs } }), api }
  }

  it('uses the user from the technician store without calling the API', async () => {
    const { wrapper, api } = await mountWith(
      { userId: 5, showTooltip: true },
      vi.fn(() => ({ id: 5, name: 'Ann', avatar: 'a.png' }))
    )
    expect(api.getGlobalUserApi).not.toHaveBeenCalled()
    expect(wrapper.findComponent({ name: 'MAvatar' }).attributes('src')).toBe('a.png')
    expect(wrapper.text()).toContain('Ann')
  })

  it('fetches an archived user when not in the store', async () => {
    const { wrapper, api } = await mountWith(
      { userId: 9 },
      vi.fn(() => null),
      vi.fn().mockResolvedValue({ id: 9, avatar: 'b.png' })
    )
    expect(api.getGlobalUserApi).toHaveBeenCalledWith(9, { archived: true })
    await new Promise((r) => setTimeout(r))
    expect(wrapper.findComponent({ name: 'MAvatar' }).attributes('src')).toBe('b.png')
  })

  it('skips the API for the system and guest users', async () => {
    for (const id of [-93102, -93103]) {
      const { api } = await mountWith(
        { userId: id },
        vi.fn(() => null),
        vi.fn()
      )
      expect(api.getGlobalUserApi).not.toHaveBeenCalled()
    }
  })

  it('translates the default "system" text and keeps a custom one in the tooltip', async () => {
    const { wrapper } = await mountWith({ showTooltip: true, defaultText: 'Bot' }, vi.fn())
    expect(wrapper.text()).toContain('Bot')
    expect(wrapper.findComponent({ name: 'MAvatar' }).attributes('src')).toBeUndefined()
  })

  it('applies the on-call and calling classes and renders the online state', async () => {
    const { wrapper } = await mountWith(
      { isCalling: true, onCall: true, showOnlineStatus: true, isOnline: true },
      vi.fn()
    )
    const cls = wrapper.findComponent({ name: 'MAvatar' }).classes()
    expect(cls).toEqual(expect.arrayContaining(['calling', 'on-call']))
    expect(wrapper.find('.chat-status').classes()).toContain('online')
  })
})
