import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { openCompose } = vi.hoisted(() => ({ openCompose: vi.fn() }))
vi.mock('@/components/email-notification/email-notification-container.vue', () => ({
  default: {
    name: 'EmailNotificationContainer',
    props: ['resource', 'resourceId', 'moduleName', 'disabled', 'watcher', 'stickySearch'],
    template:
      '<div class="container"><slot name="add-controls" /><slot v-if="empty" name="empty-state" :openCompose="openCompose" /><slot v-else name="item" :item="{ id: 1 }" /></div>',
    data: () => ({ empty: true }),
    methods: { openCompose },
  },
}))
vi.mock('../notification-item.vue', () => ({
  default: { name: 'NotificationItem', props: ['notification'], template: '<div class="item" />' },
}))

import PanelNotifications from '@/components/email-notification/panel-notifications.vue'

function mountPanel(props = {}) {
  return mount(PanelNotifications, {
    props: { resource: { id: 7 }, resourceId: 7, moduleName: 'contract', ...props },
    global: {
      stubs: {
        FlotoScrollView: { template: '<div><slot /></div>' },
        DetailEmptyState: {
          name: 'DetailEmptyState',
          props: ['icon', 'title', 'subtitle'],
          template: '<div class="empty"><slot name="actions" /></div>',
        },
        MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
        MIcon: { template: '<i />' },
      },
    },
  })
}

const container = (wrapper) => wrapper.findComponent({ name: 'EmailNotificationContainer' })

describe('PanelNotifications', () => {
  it('defaults the compose prefill to an empty object', () => {
    expect(container(mountPanel()).props('watcher')).toEqual({})
  })

  // Modules that used to pre-fill the Notifications tab pass the same object here.
  it('forwards the compose prefill to the container', () => {
    const watcher = { emails: ['a@b.c'], content: 'CON-7' }
    expect(container(mountPanel({ watcher })).props('watcher')).toEqual(watcher)
  })

  it('drops the container search bar, which the panel header owns', () => {
    expect(container(mountPanel()).props('stickySearch')).toBe(false)
  })

  it('renders the illustrated empty state with its own Send Email action', () => {
    const wrapper = mountPanel()
    expect(wrapper.findComponent({ name: 'DetailEmptyState' }).props('title')).toBe(
      'no_notifications_yet'
    )
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('hides the empty-state action on a read-only record', () => {
    expect(mountPanel({ disabled: true }).find('button').exists()).toBe(false)
  })

  // The header's "+" stands down while the empty state carries its own action —
  // two controls for one action otherwise.
  it('reports the list as empty until the first notification renders', async () => {
    const wrapper = mountPanel()
    expect(wrapper.vm.isEmpty).toBe(true)

    container(wrapper).vm.empty = false
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'NotificationItem' }).exists()).toBe(true)
    expect(wrapper.vm.isEmpty).toBe(false)
  })

  it('exposes openCompose so the panel header can drive the container', () => {
    const wrapper = mountPanel()
    wrapper.vm.openCompose()
    expect(openCompose).toHaveBeenCalled()
  })
})
