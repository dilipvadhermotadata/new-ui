import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))

vi.mock('@components/approval/approval-container.vue', () => ({
  default: {
    name: 'ApprovalContainer',
    // Typed, not a string array: `disabled` is written as a bare attribute in
    // the source, and only a Boolean prop coerces that to true.
    props: {
      moduleName: { type: String, default: undefined },
      resourceId: { type: Number, default: undefined },
      disabled: { type: Boolean, default: false },
    },
    template: '<div class="stub-ApprovalContainer" />',
  },
}))

import KnowledgeApprovalContainer from '../knowledge-approval-container.vue'
import ApprovalContainer from '@components/approval/approval-container.vue'

// The global FlotoDrawer stub renders only its default slot, which would hide
// the title and trigger slots entirely. Overridden locally so all three are
// rendered and the open/hide contract can be exercised for real.
const DrawerStub = {
  name: 'FlotoDrawer',
  props: { open: { type: Boolean, default: false } },
  emits: ['hide'],
  template: `
    <div class="stub-FlotoDrawer">
      <div class="dw-title"><slot name="title" /></div>
      <div class="dw-trigger"><slot name="trigger" :open-drawer="openDrawer" /></div>
      <div class="dw-body"><slot /></div>
    </div>`,
  setup() {
    return { openDrawer: vi.fn() }
  },
}

const factory = (props = {}, slots = {}) =>
  mount(KnowledgeApprovalContainer, {
    props: { resourceId: 42, ...props },
    slots,
    global: { stubs: { FlotoDrawer: DrawerStub } },
  })

const drawerOf = (w) => w.findComponent(DrawerStub)
// MButton is globally stubbed as a div, so the default trigger is .stub-MButton
const triggerButton = (w) => w.find('.dw-trigger .stub-MButton')

describe('KnowledgeApprovalContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named KnowledgeApprovalContainer', () => {
      expect(KnowledgeApprovalContainer.name).toBe('KnowledgeApprovalContainer')
    })

    it('renders a drawer', () => {
      expect(drawerOf(factory()).exists()).toBe(true)
    })

    it('renders the approval container in the drawer body', () => {
      const wrapper = factory()
      expect(wrapper.find('.dw-body').findComponent(ApprovalContainer).exists()).toBe(true)
    })
  })

  describe('the approval container it wraps', () => {
    it('passes the resource id through', () => {
      expect(factory({ resourceId: 7 }).findComponent(ApprovalContainer).props('resourceId')).toBe(
        7
      )
    })

    it('scopes it to the knowledge module', () => {
      expect(factory().findComponent(ApprovalContainer).props('moduleName')).toBe('knowledge')
    })

    it('renders it read-only', () => {
      expect(factory().findComponent(ApprovalContainer).props('disabled')).toBe(true)
    })
  })

  describe('title', () => {
    it('renders the default translation key in the title slot', () => {
      expect(factory().find('.dw-title').text()).toBe('approval_details')
    })

    it('renders a custom title when one is given', () => {
      expect(factory({ title: 'Custom Title' }).find('.dw-title').text()).toBe('Custom Title')
    })

    it('falls back to the default for an empty title', () => {
      expect(factory({ title: '' }).find('.dw-title').text()).toBe('approval_details')
    })
  })

  describe('default trigger', () => {
    it('renders a button when the caller supplies no trigger slot', () => {
      expect(triggerButton(factory()).exists()).toBe(true)
    })

    it('labels the button with the approval details key', () => {
      expect(triggerButton(factory()).text()).toContain('approval_details')
    })

    it('renders the my-approval icon on the button', () => {
      const icon = factory().find('.dw-trigger').findComponent({ name: 'MIcon' })
      expect(icon.exists()).toBe(true)
      expect(icon.attributes('name')).toBe('my-approval')
    })
  })

  describe('opening and closing', () => {
    it('starts closed', () => {
      expect(drawerOf(factory()).props('open')).toBe(false)
    })

    it('opens when the default trigger is clicked', async () => {
      const wrapper = factory()
      await triggerButton(wrapper).trigger('click')
      expect(drawerOf(wrapper).props('open')).toBe(true)
    })

    it('closes again when the drawer emits hide', async () => {
      const wrapper = factory()
      await triggerButton(wrapper).trigger('click')
      expect(drawerOf(wrapper).props('open')).toBe(true)

      drawerOf(wrapper).vm.$emit('hide')
      await wrapper.vm.$nextTick()
      expect(drawerOf(wrapper).props('open')).toBe(false)
    })

    it('stays closed when hide fires while already closed', async () => {
      const wrapper = factory()
      drawerOf(wrapper).vm.$emit('hide')
      await wrapper.vm.$nextTick()
      expect(drawerOf(wrapper).props('open')).toBe(false)
    })

    it('can be reopened after closing', async () => {
      const wrapper = factory()
      await triggerButton(wrapper).trigger('click')
      drawerOf(wrapper).vm.$emit('hide')
      await wrapper.vm.$nextTick()
      await triggerButton(wrapper).trigger('click')
      expect(drawerOf(wrapper).props('open')).toBe(true)
    })
  })

  describe('custom trigger slot', () => {
    it('replaces the default button when a trigger slot is given', () => {
      const wrapper = factory({}, { trigger: '<span class="my-trigger">open me</span>' })
      expect(wrapper.find('.my-trigger').exists()).toBe(true)
      expect(triggerButton(wrapper).exists()).toBe(false)
    })

    it('hands the drawer slot props down to the custom trigger', () => {
      const wrapper = factory(
        {},
        {
          trigger:
            '<template #trigger="s"><span class="my-trigger">{{ typeof s.openDrawer }}</span></template>',
        }
      )
      expect(wrapper.find('.my-trigger').text()).toBe('function')
    })
  })
})
