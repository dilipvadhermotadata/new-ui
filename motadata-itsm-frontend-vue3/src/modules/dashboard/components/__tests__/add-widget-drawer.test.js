import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import AddWidgetDrawer from '../add-widget-drawer.vue'

const stubs = {
  FlotoDrawer: {
    props: ['open'],
    emits: ['hide'],
    template: '<div><slot /><slot name="actions" /></div>',
  },
  FlotoFixedView: { template: '<div><slot /></div>' },
  MTab: {
    name: 'MTab',
    props: ['activeKey'],
    emits: ['update:activeKey'],
    template: '<div><slot /></div>',
  },
  MTabPane: { name: 'MTabPane', props: ['tab'], template: '<span />' },
  MInput: {
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<input />',
  },
  MButton: { emits: ['click'], template: '<button @click="$emit(\'click\')"><slot /></button>' },
  MIcon: true,
}

const mountDrawer = (props = {}) =>
  shallowMount(AddWidgetDrawer, { props: { open: true, ...props }, global: { stubs } })

const switchTab = (w, key) => w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', key)
const library = (w) => w.findComponent({ name: 'WidgetLibrary' })
const picker = (w) => w.findComponent({ name: 'WidgetTypePicker' })

describe('AddWidgetDrawer', () => {
  it('opens on the create tab with the type picker and no search', () => {
    const w = mountDrawer()
    expect(picker(w).exists()).toBe(true)
    expect(picker(w).props('allowGroup')).toBe(true)
    expect(library(w).exists()).toBe(false)
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(false)
    expect(w.findAllComponents({ name: 'MTabPane' }).map((t) => t.props('tab'))).toEqual([
      'create_widget',
      'predefined',
      'created_by_me',
      'shared_with_me',
      'archived',
    ])
  })

  it.each(['predefined', 'created_by_me', 'shared_with_me', 'archived'])(
    'the %s tab shows the library filtered by that privacy scope',
    async (key) => {
      const w = mountDrawer({ placedKeys: ['a'] })
      await switchTab(w, key)
      expect(picker(w).exists()).toBe(false)
      expect(library(w).props()).toMatchObject({ privacy: key, placedKeys: ['a'], search: '' })
    }
  )

  it('passes the search term down to the library', async () => {
    const w = mountDrawer()
    await switchTab(w, 'predefined')
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'cpu')
    expect(library(w).props('search')).toBe('cpu')
  })

  it('picking a type closes the drawer and emits the selection', async () => {
    const w = mountDrawer()
    picker(w).vm.$emit('select', { tab: 'widget', visulizationType: 'pie' })
    expect(w.emitted('update:open')[0]).toEqual([false])
    expect(w.emitted('select')[0]).toEqual([{ tab: 'widget', visulizationType: 'pie' }])
  })

  it('adding from the library keeps the drawer open', async () => {
    const w = mountDrawer()
    await switchTab(w, 'predefined')
    library(w).vm.$emit('add', { id: 4 })
    expect(w.emitted('add-dashlets')[0]).toEqual([{ items: [{ id: 4 }] }])
    expect(w.emitted('update:open')).toBeUndefined()
  })

  it.each(['edit', 'duplicate'])('re-emits %s from the library', async (event) => {
    const w = mountDrawer()
    await switchTab(w, 'archived')
    library(w).vm.$emit(event, { id: 9 })
    expect(w.emitted(event)[0]).toEqual([{ id: 9 }])
  })

  it.each([
    ['cancel button', (w) => w.find('button').trigger('click')],
    ['drawer hide', (w) => w.findComponent(stubs.FlotoDrawer).vm.$emit('hide')],
  ])('closing via %s resets the tab and search for next time', async (_, closeIt) => {
    const w = mountDrawer()
    await switchTab(w, 'predefined')
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'cpu')
    await closeIt(w)
    await w.vm.$nextTick()
    expect(w.emitted('update:open')[0]).toEqual([false])
    expect(picker(w).exists()).toBe(true)
    await switchTab(w, 'predefined')
    expect(library(w).props('search')).toBe('')
  })
})
