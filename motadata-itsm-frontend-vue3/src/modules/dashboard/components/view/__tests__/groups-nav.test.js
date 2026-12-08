import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, defineComponent } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p?.term !== undefined ? `${k}:${p.term}` : k), tc: (k) => k }),
}))

const focusSpy = vi.hoisted(() => vi.fn())

import GroupsNav from '../groups-nav.vue'

const MPopover = defineComponent({
  name: 'MPopover',
  props: ['open'],
  emits: ['update:open'],
  setup(_, { slots }) {
    return () => h('div', [slots.trigger?.(), slots.content?.()])
  },
})

const MInput = defineComponent({
  name: 'MInput',
  props: ['modelValue'],
  emits: ['update:modelValue', 'keydown'],
  setup(props, { slots, emit, expose }) {
    expose({ focus: focusSpy })
    return () =>
      h('input', {
        class: 'search',
        value: props.modelValue,
        onKeydown: (e) => emit('keydown', e),
      })
  },
})

const MMenuItem = defineComponent({
  name: 'MMenuItem',
  emits: ['click'],
  setup(_, { slots, emit }) {
    return () => h('li', { class: 'entry', onClick: () => emit('click') }, slots.default?.())
  },
})

const MButton = defineComponent({
  name: 'MButton',
  emits: ['click'],
  setup(_, { slots, emit }) {
    return () => h('button', { onClick: () => emit('click') }, slots.default?.())
  },
})

const entries = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: `Group ${i}`, count: i }))

const mountNav = (props = {}) =>
  mount(GroupsNav, {
    props: { entries: entries(3), ...props },
    global: {
      stubs: { MPopover, MInput, MMenuItem, MButton, MMenu: { template: '<ul><slot /></ul>' } },
    },
  })

describe('GroupsNav', () => {
  it('lists the entries and marks the current one', () => {
    const wrapper = mountNav({ current: 'g1' })
    expect(wrapper.findAll('.entry')).toHaveLength(3)
    expect(wrapper.findAll('.font-semibold')).toHaveLength(1)
    expect(wrapper.find('.font-semibold').text()).toBe('Group 1')
  })

  it('shows the search box only for long lists', () => {
    expect(mountNav().findComponent({ name: 'MInput' }).exists()).toBe(false)
    expect(
      mountNav({ entries: entries(7) })
        .findComponent({ name: 'MInput' })
        .exists()
    ).toBe(true)
  })

  it('picking an entry closes the popover and jumps', async () => {
    const wrapper = mountNav()
    await wrapper.findAll('.entry')[2].trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.emitted('jump')).toEqual([['g2']])
  })

  it('forwards popover open changes', async () => {
    const wrapper = mountNav()
    await wrapper.findComponent({ name: 'MPopover' }).vm.$emit('update:open', true)
    expect(wrapper.emitted('update:open')).toEqual([[true]])
  })

  it('filters by the search term and shows an empty message', async () => {
    const wrapper = mountNav({ entries: entries(8) })
    const input = wrapper.findComponent({ name: 'MInput' })
    await input.vm.$emit('update:modelValue', ' group 3 ')
    expect(wrapper.findAll('.entry')).toHaveLength(1)
    await input.vm.$emit('update:modelValue', 'zzz')
    expect(wrapper.findAll('.entry')).toHaveLength(0)
    expect(wrapper.text()).toContain('no_group_matches:zzz')
  })

  it('enter in the search jumps to the first match, and does nothing without one', async () => {
    const wrapper = mountNav({ entries: entries(8) })
    const input = wrapper.findComponent({ name: 'MInput' })
    await input.vm.$emit('update:modelValue', 'group 5')
    await input.vm.$emit('keydown', { key: 'Enter' })
    expect(wrapper.emitted('jump')).toEqual([['g5']])
    await input.vm.$emit('update:modelValue', 'nope')
    await input.vm.$emit('keydown', { key: 'Enter' })
    expect(wrapper.emitted('jump')).toHaveLength(1)
  })

  it.each([
    [false, 'collapse_all', true],
    [true, 'expand_all', false],
  ])('allCollapsed=%s labels %s and emits %s', async (allCollapsed, label, payload) => {
    const wrapper = mountNav({ allCollapsed })
    const btn = wrapper.findAll('button').find((b) => b.text().includes(label))
    expect(btn).toBeTruthy()
    await btn.trigger('click')
    expect(wrapper.emitted('collapse-all')).toEqual([[payload]])
  })

  it('clears the search and focuses the box when reopened', async () => {
    const wrapper = mountNav({ entries: entries(8) })
    const input = wrapper.findComponent({ name: 'MInput' })
    await input.vm.$emit('update:modelValue', 'group 1')
    expect(wrapper.findAll('.entry')).toHaveLength(1)
    await wrapper.setProps({ open: true })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.entry')).toHaveLength(8)
    expect(focusSpy).toHaveBeenCalled()
    await wrapper.setProps({ open: false })
  })
})
