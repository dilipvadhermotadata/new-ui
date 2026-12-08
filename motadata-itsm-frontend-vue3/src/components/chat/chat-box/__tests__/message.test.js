import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => `formatted-${val}`),
}))

const auth = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    loggedIn: ref(true),
    isPortalLogin: ref(false),
    accessToken: ref('tok123'),
    publicAccessToken: ref(''),
  }
})

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => auth,
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: { value: [] },
  }),
}))

vi.mock('@data/attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, url: '/download/' })),
}))

import Message from '../message.vue'

const defaultProps = {
  message: { message: '<p>Hello</p>' },
  senderId: 5,
}

const mountComp = (props = {}) =>
  mount(Message, {
    props: { ...defaultProps, ...props },
  })

describe('Message', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isMyMessage defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('isMyMessage')).toBe(false)
  })

  it('applies my-message class on root when isMyMessage is true', () => {
    const wrapper = mountComp({ isMyMessage: true })
    expect(wrapper.find('.message').classes()).toContain('my-message')
  })

  it('renders message HTML via v-html when no attachments', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.content').element.innerHTML).toContain('<p>Hello</p>')
  })

  it('renders attachment file name when attachments are provided', () => {
    const wrapper = mountComp({
      attachments: [{ realName: 'doc.pdf', id: 1 }],
    })
    expect(wrapper.text()).toContain('doc.pdf')
  })

  it('shows justify-end class when isMyMessage is true', () => {
    const wrapper = mountComp({ isMyMessage: true })
    expect(wrapper.find('.flex').classes()).toContain('justify-end')
  })

  it('does not show justify-end class when isMyMessage is false', () => {
    const wrapper = mountComp({ isMyMessage: false })
    const flexDiv = wrapper.find('.message > .flex')
    expect(flexDiv.classes()).not.toContain('justify-end')
  })

  it('date defaults to undefined', () => {
    const wrapper = mountComp()
    expect(wrapper.props('date')).toBeUndefined()
  })

  it('requester defaults to undefined', () => {
    const wrapper = mountComp()
    expect(wrapper.props('requester')).toBeUndefined()
  })

  it('chatConfig defaults to empty object', () => {
    const wrapper = mountComp()
    expect(wrapper.props('chatConfig')).toEqual({})
  })

  it('owner computed returns requester when senderId matches', () => {
    const wrapper = mountComp({
      senderId: 10,
      requester: { id: 10, name: 'Req' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.owner).toEqual({ id: 10, name: 'Req' })
  })

  it('owner computed returns participant when senderId matches', () => {
    const wrapper = mountComp({
      senderId: 20,
      participant: { id: 20, name: 'Part' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.owner).toEqual({ id: 20, name: 'Part' })
  })

  it('owner computed falls back to empty object', () => {
    const wrapper = mountComp({ senderId: 999 })
    const state = wrapper.vm.$.setupState
    expect(state.owner).toEqual({})
  })

  it('shows bot avatar image for senderId -93101', () => {
    const wrapper = mountComp({ senderId: -93101, isMyMessage: false })
    const imgs = wrapper.findAll('img')
    expect(imgs.length).toBeGreaterThan(0)
  })

  describe('technician sender avatar', () => {
    const stubs = { FlotoUserAvatar: { name: 'FlotoUserAvatar', template: '<span />' } }

    afterEach(() => {
      auth.loggedIn.value = true
    })

    it('shows the user avatar when logged in', () => {
      const wrapper = mount(Message, { props: defaultProps, global: { stubs } })
      expect(wrapper.findComponent({ name: 'FlotoUserAvatar' }).exists()).toBe(true)
      expect(wrapper.find('img').exists()).toBe(false)
    })

    it('shows the logo instead of the avatar when logged out', () => {
      auth.loggedIn.value = false
      const wrapper = mount(Message, { props: defaultProps, global: { stubs } })
      expect(wrapper.find('img').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoUserAvatar' }).exists()).toBe(false)
    })
  })
})
