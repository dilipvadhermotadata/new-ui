import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

const te = vi.fn(() => true)
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, te }),
}))

import DashboardListingRow from '../dashboard-listing-row.vue'

const MIcon = defineComponent({
  props: ['name', 'title'],
  emits: ['click'],
  setup:
    (props, { emit }) =>
    () =>
      h('i', {
        class: 'icon',
        'data-name': props.name,
        title: props.title,
        onClick: (e) => emit('click', e),
      }),
})
const MDropdown = defineComponent({
  props: ['open'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'dropdown' }, [slots.trigger?.(), slots.menu?.()]),
})
const MMenuItem = defineComponent({
  emits: ['click'],
  setup:
    (_, { slots, emit }) =>
    () =>
      h('li', { onClick: () => emit('click') }, slots.default?.()),
})
const FlotoDeleteBtn = defineComponent({
  name: 'FlotoDeleteBtn',
  emits: ['confirm'],
  setup:
    (_, { slots }) =>
    () =>
      h('span', { class: 'del' }, slots.default?.()),
})
const passthrough = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      h('div', slots.default?.()),
})

const dash = (extra = {}) => ({ id: 1, name: 'Ops board', ...extra })
let wrapper
const mountRow = (props = {}) => {
  wrapper = mount(DashboardListingRow, {
    props: { dashboard: dash(), ...props },
    global: {
      stubs: {
        MIcon,
        MDropdown,
        MMenuItem,
        FlotoDeleteBtn,
        MMenu: passthrough,
        MButton: passthrough,
      },
    },
  })
  return wrapper
}
const row = () => wrapper.find('[role="option"]')
const icon = (name) => wrapper.find(`.icon[data-name="${name}"]`)

describe('DashboardListingRow', () => {
  afterEach(() => {
    wrapper?.unmount()
    te.mockReturnValue(true)
  })

  it('shows the name and marks the row selected state for assistive tech', () => {
    mountRow({ active: true })
    expect(wrapper.find('.db-row__name').text()).toBe('Ops board')
    expect(wrapper.find('.db-row__name').classes()).toContain('text-primary')
    expect(row().attributes('aria-selected')).toBe('true')
  })

  it.each([
    ['click', (r) => r.trigger('click')],
    ['Enter', (r) => r.trigger('keydown.enter')],
    ['Space', (r) => r.trigger('keydown.space')],
  ])('selects the dashboard on %s', async (_, act) => {
    mountRow()
    await act(row())
    expect(wrapper.emitted('select')[0]).toEqual([dash()])
  })

  describe('kind icon', () => {
    it.each([
      [
        'locked, ships with product',
        { deleteableOob: false },
        'predefined-dashboard',
        'predefined',
      ],
      ['own board', {}, 'created-dashboard', 'created_by_me'],
      [
        'own board, updatable',
        { updatebleOob: true, deleteableOob: true },
        'created-dashboard',
        'created_by_me',
      ],
      ['shared (not updatable)', { updatebleOob: false }, 'shared-dashboard', 'shared_with_me'],
      [
        'predefined beats not-updatable',
        { updatebleOob: false, deleteableOob: false },
        'predefined-dashboard',
        'predefined',
      ],
    ])('%s', (_, flags, name, label) => {
      mountRow({ dashboard: dash(flags) })
      expect(icon(name).attributes('title')).toBe(label)
    })
  })

  describe('default dashboard', () => {
    it('pinned: the home icon replaces the kind icon, bold name, tight padding', () => {
      mountRow({ isDefault: true, showAsPinned: true })
      expect(icon('house').exists()).toBe(true)
      expect(wrapper.findAll('.icon[data-name="house"]')).toHaveLength(1)
      expect(icon('created-dashboard').exists()).toBe(false)
      expect(row().classes()).toContain('pl-2')
    })

    it('in the list: keeps the kind icon and adds a trailing home badge', () => {
      mountRow({ isDefault: true, showAsPinned: false })
      expect(icon('created-dashboard').exists()).toBe(true)
      expect(icon('house').attributes('title')).toBe('default_dashboard')
      expect(row().classes()).toContain('pl-6')
    })

    it('a non-default row has no home icon', () => {
      mountRow()
      expect(icon('house').exists()).toBe(false)
    })
  })

  describe('favourite', () => {
    it.each([
      [true, 'remove_from_favourite'],
      [false, 'add_to_favourite'],
    ])('isFavourite=%s titles the star %s', (isFavourite, title) => {
      mountRow({ isFavourite })
      expect(icon('star').attributes('title')).toBe(title)
    })

    it('toggling the star does not also select the row', async () => {
      mountRow()
      await icon('star').trigger('click')
      expect(wrapper.emitted('favourite')[0]).toEqual([dash()])
      expect(wrapper.emitted('select')).toBeUndefined()
    })
  })

  describe('action menu', () => {
    const open = async () => {
      await row().trigger('mouseenter')
    }
    const items = () => wrapper.findAll('li').map((li) => li.text())

    it.each([['not manageable', { canManage: false }]])(
      'is never mounted when %s',
      async (_, props) => {
        mountRow(props)
        await open()
        expect(wrapper.find('.dropdown').exists()).toBe(false)
      }
    )

    it('mounts on hover only, and unmounts when the pointer leaves', async () => {
      mountRow({ canManage: true })
      expect(wrapper.find('.dropdown').exists()).toBe(false)
      await open()
      expect(wrapper.find('.dropdown').exists()).toBe(true)
      await row().trigger('mouseleave')
      expect(wrapper.find('.dropdown').exists()).toBe(false)
    })

    it('offers edit, clone, default and delete for an ordinary dashboard', async () => {
      mountRow({ canManage: true })
      await open()
      expect(items()).toEqual(['edit', 'clone', 'mark_as_default', 'remove'])
    })

    it('hides what a predefined, already-default dashboard cannot do', async () => {
      mountRow({
        canManage: true,
        isDefault: true,
        dashboard: dash({ updatebleOob: false, deleteableOob: false }),
      })
      await open()
      expect(items()).toEqual(['clone'])
    })

    it('falls back to the default label when mark_as_default is not translated', async () => {
      te.mockReturnValue(false)
      mountRow({ canManage: true })
      await open()
      expect(items()).toContain('default_dashboard')
      expect(items()).not.toContain('mark_as_default')
    })

    it.each([
      ['edit', 0],
      ['clone', 1],
      ['default', 2],
    ])('emits the %s action with the dashboard', async (type, idx) => {
      mountRow({ canManage: true })
      await open()
      await wrapper.findAll('li')[idx].trigger('click')
      expect(wrapper.emitted('action')[0]).toEqual([{ type, dashboard: dash() }])
      expect(wrapper.emitted('select')).toBeUndefined()
    })

    it('emits delete only from the confirmed delete button', async () => {
      mountRow({ canManage: true })
      await open()
      wrapper.findComponent(FlotoDeleteBtn).vm.$emit('confirm')
      expect(wrapper.emitted('action')[0]).toEqual([{ type: 'delete', dashboard: dash() }])
    })

    it('closes and unhovers when the list recycles the row for another dashboard', async () => {
      mountRow({ canManage: true })
      await open()
      expect(wrapper.find('.dropdown').exists()).toBe(true)
      await wrapper.setProps({ dashboard: dash({ id: 2, name: 'Other' }) })
      expect(wrapper.find('.dropdown').exists()).toBe(false)
    })
  })
})
