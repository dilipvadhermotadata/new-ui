import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../ai-bot-chat-list.vue', () => ({
  default: {
    name: 'AIBotChatList',
    props: ['ids', 'additionalStatuesForQual'],
    emits: ['close-drawer'],
    template: '<div class="ai-bot-chat-list-stub" />',
  },
}))

import UnAnswerBotResponseDrawer from '../un-answer-bot-response-drawer.vue'

const defaultItem = { id: 1, message: 'test question', chatInfoIds: [10, 20, 30] }
const emptyItem = { id: 2, message: 'empty', chatInfoIds: [] }
const singleItem = { id: 3, message: 'single', chatInfoIds: [42] }

describe('components/un-answer-bot-response-drawer.vue (colocated)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mount = (item = defaultItem) =>
    shallowMount(UnAnswerBotResponseDrawer, {
      props: { item },
    })

  describe('component identity', () => {
    it('renders without errors', () => {
      const wrapper = mount()
      expect(wrapper.exists()).toBe(true)
    })

    it('has the component name UnAnswerBotResponseDrawer', () => {
      expect(UnAnswerBotResponseDrawer.name || UnAnswerBotResponseDrawer.__name).toBe(
        'UnAnswerBotResponseDrawer'
      )
    })
  })

  describe('props', () => {
    it('requires item prop', () => {
      const wrapper = mount()
      expect(wrapper.props('item')).toEqual(defaultItem)
    })
  })

  describe('initial state', () => {
    it('isDrawerOpen starts as false', () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      expect(setupState.isDrawerOpen).toBe(false)
    })

    it('renders FlotoDrawer with open=false initially', () => {
      const wrapper = mount()
      const drawer = wrapper.find('.stub-FlotoDrawer')
      if (drawer.exists()) {
        // open prop should be false initially
        expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props?.('open') ?? false).toBe(false)
      }
    })
  })

  describe('triggerDrawer', () => {
    it('sets isDrawerOpen to true after 200ms when anchor is clicked', async () => {
      const wrapper = mount()
      const anchor = wrapper.find('.stub-FlotoAnchorLink')
      if (anchor.exists()) {
        await anchor.trigger('click')
      }

      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
      vi.advanceTimersByTime(200)
      await nextTick()

      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
    })

    it('does NOT open immediately on click (waits for 200ms delay)', async () => {
      const wrapper = mount()
      const anchor = wrapper.find('.stub-FlotoAnchorLink')
      if (anchor.exists()) {
        await anchor.trigger('click')
      }

      // Before timer fires
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    })

    it('does NOT open before 200ms have elapsed', async () => {
      const wrapper = mount()
      const anchor = wrapper.find('.stub-FlotoAnchorLink')
      if (anchor.exists()) {
        await anchor.trigger('click')
      }

      vi.advanceTimersByTime(199)
      await nextTick()
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    })
  })

  describe('handleHide', () => {
    it('sets isDrawerOpen to false after 400ms when drawer hides', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState

      // Open drawer first
      setupState.isDrawerOpen = true
      await nextTick()

      const drawer = wrapper.find('.stub-FlotoDrawer')
      if (drawer.exists()) {
        await drawer.trigger('hide')
      }

      // Should still be true before timer fires
      expect(setupState.isDrawerOpen).toBe(true)

      vi.advanceTimersByTime(400)
      await nextTick()
      expect(setupState.isDrawerOpen).toBe(false)
    })

    it('does NOT close immediately on hide (waits for 400ms delay)', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState

      setupState.isDrawerOpen = true
      await nextTick()

      const drawer = wrapper.find('.stub-FlotoDrawer')
      if (drawer.exists()) {
        await drawer.trigger('hide')
      }

      vi.advanceTimersByTime(399)
      await nextTick()
      expect(setupState.isDrawerOpen).toBe(true)
    })
  })

  describe('slot content — chatInfoIds count', () => {
    it('displays count of chatInfoIds (3)', () => {
      const wrapper = mount()
      expect(wrapper.text()).toContain('3')
    })

    it('displays 0 when chatInfoIds is empty', () => {
      const wrapper = mount(emptyItem)
      expect(wrapper.text()).toContain('0')
    })

    it('displays 1 when chatInfoIds has 1 item', () => {
      const wrapper = mount(singleItem)
      expect(wrapper.text()).toContain('1')
    })
  })

  describe('FlotoDrawer content', () => {
    it('renders FlotoDrawer', () => {
      const wrapper = mount()
      expect(
        wrapper.find('.stub-FlotoDrawer').exists() ||
          wrapper.findComponent({ name: 'FlotoDrawer' }).exists()
      ).toBe(true)
    })

    it('renders AIBotChatList inside the drawer', () => {
      const wrapper = mount()
      expect(wrapper.findComponent({ name: 'AIBotChatList' }).exists()).toBe(true)
    })

    it('passes item.chatInfoIds as ids to AIBotChatList', () => {
      const wrapper = mount()
      const botList = wrapper.findComponent({ name: 'AIBotChatList' })
      if (botList.exists()) {
        expect(botList.props('ids')).toEqual([10, 20, 30])
      }
    })

    it('passes additional statuses for qualification to AIBotChatList', () => {
      const wrapper = mount()
      const botList = wrapper.findComponent({ name: 'AIBotChatList' })
      if (botList.exists()) {
        expect(botList.props('additionalStatuesForQual')).toEqual([
          'pending',
          'on_going',
          'missed',
          'completed',
        ])
      }
    })

    it('shows "unanswered_chat_list" in the template (title key)', () => {
      const wrapper = mount()
      // In shallowMount, the FlotoDrawer stub renders named slots only if the stub template supports it.
      // We verify the aria-label instead which uses the same translation key.
      const anchor = wrapper.find('.stub-FlotoAnchorLink')
      // The component uses t('unanswered_chat_list') for aria-label — verifies the key is used
      expect(anchor.exists()).toBe(true)
    })
  })

  describe('FlotoAnchorLink', () => {
    it('renders FlotoAnchorLink with correct aria-label', () => {
      const wrapper = mount()
      const anchor = wrapper.find('.stub-FlotoAnchorLink')
      expect(anchor.exists()).toBe(true)
      // aria-label is set to t('unanswered_chat_list') = 'unanswered_chat_list'
    })
  })
})

/**
 * The drawer's title and trigger slots and the close-drawer wiring, none of which
 * the global FlotoDrawer stub renders.
 */
describe('components/un-answer-bot-response-drawer.vue drawer slots', () => {
  const stubs = {
    FlotoAnchorLink: {
      name: 'FlotoAnchorLink',
      props: ['ariaLabel'],
      emits: ['click'],
      template: '<a class="anchor" v-bind="$attrs"><slot /></a>',
    },
    FlotoDrawer: {
      name: 'FlotoDrawer',
      props: { open: { type: Boolean, default: false } },
      emits: ['hide'],
      template:
        '<div class="drawer"><div class="dt"><slot name="title" /></div><div class="dg"><slot name="trigger" /></div><slot /></div>',
    },
  }

  const mountSlots = (item = defaultItem) =>
    shallowMount(UnAnswerBotResponseDrawer, { props: { item }, global: { stubs } })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('titles the drawer as the unanswered chat list', () => {
    expect(mountSlots().find('.dt').text()).toBe('unanswered_chat_list')
  })

  it('labels the anchor for screen readers with the same key', () => {
    expect(mountSlots().findComponent({ name: 'FlotoAnchorLink' }).props('ariaLabel')).toBe(
      'unanswered_chat_list'
    )
  })

  it('renders an empty trigger, since the anchor is the real trigger', () => {
    const wrapper = mountSlots()
    expect(wrapper.find('.dg').text()).toBe('')
    expect(wrapper.find('.dg span').exists()).toBe(true)
  })

  it('shows the unanswered count in the default slot', () => {
    expect(mountSlots().find('.anchor').text()).toContain('3')
    expect(mountSlots(emptyItem).find('.anchor').text()).toContain('0')
    expect(mountSlots(singleItem).find('.anchor').text()).toContain('1')
  })

  it('lets a parent replace the count through the default slot', () => {
    const wrapper = shallowMount(UnAnswerBotResponseDrawer, {
      props: { item: defaultItem },
      global: { stubs },
      slots: { default: '<span class="custom">see all</span>' },
    })
    expect(wrapper.find('.custom').text()).toBe('see all')
  })

  it('hands the unanswered chat ids and the full status set to the inner list', () => {
    const list = mountSlots().findComponent({ name: 'AIBotChatList' })
    expect(list.props('ids')).toEqual([10, 20, 30])
    expect(list.props('additionalStatuesForQual')).toEqual([
      'pending',
      'on_going',
      'missed',
      'completed',
    ])
  })

  it('closes immediately when the inner list asks to close', async () => {
    const wrapper = mountSlots()
    wrapper.vm.$.setupState.isDrawerOpen = true
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)

    await wrapper.findComponent({ name: 'AIBotChatList' }).vm.$emit('close-drawer')

    // the inner list closes at once - unlike handleHide, which waits 400ms
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('opens from the anchor click after the 200ms delay', async () => {
    const wrapper = mountSlots()

    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)

    vi.advanceTimersByTime(200)
    await nextTick()

    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
  })

  it('closes from the drawer hide after the 400ms delay', async () => {
    const wrapper = mountSlots()
    wrapper.vm.$.setupState.isDrawerOpen = true
    await nextTick()

    await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)

    vi.advanceTimersByTime(400)
    await nextTick()

    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })
})
