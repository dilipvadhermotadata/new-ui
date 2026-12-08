import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import SoftwareCategoryListItem from '../../components/software-category-list-item.vue'

describe('SoftwareCategoryListItem', () => {
  const defaultCategory = {
    id: 1,
    name: 'System Software',
    canEdit: true,
    canDelete: true,
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SoftwareCategoryListItem, {
      props: { category: defaultCategory, canAdd: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts category prop', () => {
    const wrapper = shallowMount(SoftwareCategoryListItem, {
      props: { category: defaultCategory, canAdd: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('category')).toEqual(defaultCategory)
  })

  it('defaults allowActiveSwitch to false', () => {
    const wrapper = shallowMount(SoftwareCategoryListItem, {
      props: { category: defaultCategory, canAdd: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('allowActiveSwitch')).toBe(false)
  })

  it('shows switch when allowActiveSwitch is true', () => {
    const wrapper = shallowMount(SoftwareCategoryListItem, {
      props: { category: defaultCategory, canAdd: true, allowActiveSwitch: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('allowActiveSwitch')).toBe(true)
  })

  it('emits click event', async () => {
    const wrapper = shallowMount(SoftwareCategoryListItem, {
      props: { category: defaultCategory, canAdd: true },
      global: { plugins: [createPinia()] },
    })
    await wrapper.find('div.flex').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(SoftwareCategoryListItem, {
      props: { category: defaultCategory, canAdd: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })
})

import { mount } from '@vue/test-utils'
import { h } from 'vue'

describe('SoftwareCategoryListItem behaviour', () => {
  const category = { id: 1, name: 'Sys', canEdit: true, canDelete: true, disabled: false }
  const edit = vi.fn()
  const InlineEdit = {
    name: 'InlineEdit',
    props: ['modelValue', 'rules', 'field'],
    emits: ['update:modelValue', 'current-editing'],
    render() {
      return h('div', this.$slots['item-renderer']?.({ edit }))
    },
  }
  const Hoverable = {
    name: 'HoverableAction',
    render() {
      return h(
        'div',
        this.$slots.default?.({
          stickAction: this.$attrs.onStick,
          unstickAction: this.$attrs.onUnstick,
        })
      )
    },
  }
  const mountIt = (props = {}, attrs = {}) =>
    mount(SoftwareCategoryListItem, {
      props: { category, canAdd: true, ...props },
      attrs,
      global: {
        stubs: {
          InlineEdit,
          HoverableAction: Hoverable,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          FlotoDeleteBtn: {
            name: 'FlotoDeleteBtn',
            props: ['message'],
            emits: ['confirm', 'trigger', 'cancel'],
            template: '<i />',
          },
          MSwitch: { name: 'MSwitch', props: ['checked'], emits: ['change'], template: '<i />' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders name and edit button which calls edit', async () => {
    const w = mountIt()
    expect(w.text()).toContain('Sys')
    await w.find('button').trigger('click')
    expect(edit).toHaveBeenCalled()
  })

  it('hides actions when disabled', () => {
    const w = mountIt({ disabled: true })
    expect(w.find('button').exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })

  it('hides edit and delete when category lacks permissions', () => {
    const w = mountIt({ category: { ...category, canEdit: false, canDelete: false } })
    expect(w.find('button').exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })

  it('delete confirm emits remove with the category and uses default message', () => {
    const w = mountIt()
    const del = w.findComponent({ name: 'FlotoDeleteBtn' })
    expect(del.props('message')).toBe('confirm_remove_item')
    del.vm.$emit('confirm')
    expect(w.emitted('remove')[0][0]).toEqual(category)
  })

  it('uses custom delete confirmation message when given', () => {
    const w = mountIt({ deleteConfirmationMessage: 'Really?' })
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe('Really?')
  })

  it('inline edit update emits merged category; current-editing is forwarded', () => {
    const w = mountIt()
    const ie = w.findComponent(InlineEdit)
    ie.vm.$emit('update:modelValue', 'New')
    ie.vm.$emit('current-editing', true)
    expect(w.emitted('update')[0][0]).toEqual({ ...category, name: 'New' })
    expect(w.emitted('current-editing')[0][0]).toBe(true)
    expect(ie.props('rules')).toEqual({ required: true, max: 150 })
  })

  it('active switch reflects !disabled and emits toggled disabled', () => {
    const w = mountIt({ allowActiveSwitch: true, category: { ...category, disabled: true } })
    const sw = w.findComponent({ name: 'MSwitch' })
    expect(sw.props('checked')).toBe(false)
    sw.vm.$emit('change', true)
    expect(w.emitted('update')[0][0].disabled).toBe(false)
  })

  it('no switch by default', () => {
    expect(mountIt().findComponent({ name: 'MSwitch' }).exists()).toBe(false)
  })

  it('root click emits click', async () => {
    const w = mountIt()
    await w.trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
  })
})
