import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['modelValue', 'addMode', 'checkDuplicate'],
    emits: ['update:modelValue', 'remove', 'cancel'],
    render() {
      return h('div', { class: 'inline-edit' }, this.modelValue)
    },
  },
}))

import SoftwareListCategoryForm from '../software-list-category-form.vue'

const baseProps = (override = {}) => ({
  apiFn: vi.fn(() => Promise.resolve([{ id: 1, name: 'x' }])),
  ...override,
})

const mountIt = (props = {}, config = {}) =>
  mount(SoftwareListCategoryForm, {
    props: baseProps(props),
    slots: { heading: 'Head', trigger: '<b class="trg">T</b>' },
    global: {
      config,
      stubs: {
        MPopover: {
          name: 'MPopover',
          render() {
            return h('div', [this.$slots.trigger?.(), this.$slots.content?.()])
          },
        },
        MButton: {
          props: ['id'],
          emits: ['click'],
          render() {
            return h(
              'button',
              { id: this.id, onClick: () => this.$emit('click') },
              this.$slots.default?.()
            )
          },
        },
      },
    },
  })

const popover = (w) => w.findComponent({ name: 'MPopover' })
const edits = (w) => w.findAllComponents({ name: 'InlineEdit' })
const rows = (w) => edits(w).filter((e) => e.props('addMode') === undefined)
const addRow = (w) => edits(w).find((e) => e.props('addMode') !== undefined)

const addItem = async (w, name) => {
  addRow(w).vm.$emit('update:modelValue', name)
  await w.vm.$nextTick()
}
const addItems = async (w, names) => {
  for (const [i, name] of names.entries()) {
    if (i > 0) {
      await w.find('#add-btn').trigger('click')
    }
    await addItem(w, name)
  }
}

describe('SoftwareListCategoryForm', () => {
  it('mounts', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('popover placement defaults bottomLeft', () => {
    expect(popover(mountIt()).vm.$attrs.placement).toBe('bottomLeft')
  })

  it('renders slots and starts in add mode with save disabled', () => {
    const w = mountIt()
    expect(w.text()).toContain('Head')
    expect(w.find('.trg').exists()).toBe(true)
    expect(edits(w)).toHaveLength(1)
    expect(w.find('#add-btn').exists()).toBe(false)
    expect(w.find('#save-btn').attributes('disabled')).toBeDefined()
  })

  it('adding via InlineEdit lists the item and swaps the add row for the add button', async () => {
    const w = mountIt()
    await addItem(w, 'cat')
    expect(rows(w).map((e) => e.text())).toEqual(['cat'])
    expect(addRow(w)).toBeUndefined()
    expect(w.find('#save-btn').attributes('disabled')).toBeUndefined()
    await w.find('#add-btn').trigger('click')
    expect(addRow(w)).toBeDefined()
    expect(w.find('#add-btn').exists()).toBe(false)
  })

  it('edit and remove events on a list row update list', async () => {
    const w = mountIt()
    await addItems(w, ['a', 'b'])
    rows(w)[0].vm.$emit('update:modelValue', 'A')
    await w.vm.$nextTick()
    expect(rows(w).map((e) => e.text())).toEqual(['A', 'b'])
    rows(w)[1].vm.$emit('remove')
    await w.vm.$nextTick()
    expect(rows(w).map((e) => e.text())).toEqual(['A'])
  })

  it('removing the last item disables save again', async () => {
    const w = mountIt()
    await addItem(w, 'a')
    rows(w)[0].vm.$emit('remove')
    await w.vm.$nextTick()
    expect(rows(w)).toHaveLength(0)
    expect(w.find('#save-btn').attributes('disabled')).toBeDefined()
  })

  it('add-mode cancel hides the add row', async () => {
    const w = mountIt()
    addRow(w).vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(addRow(w)).toBeUndefined()
    expect(w.find('#add-btn').exists()).toBe(true)
  })

  it('save button submits and cancel button hides', async () => {
    const apiFn = vi.fn(() => Promise.resolve([{ id: 1 }]))
    const w = mountIt({ apiFn })
    await addItem(w, 'x')
    await w.find('#save-btn').trigger('click')
    await flushPromises()
    expect(apiFn).toHaveBeenCalledWith([{ name: 'x' }])
    expect(w.emitted('submit')[0]).toEqual([[{ id: 1 }]])
    expect(rows(w)).toHaveLength(0)
    expect(w.find('#save-btn').attributes('disabled')).toBeDefined()
    await addItem(w, 'y')
    popover(w).vm.$emit('update:open', true)
    await w.vm.$nextTick()
    expect(popover(w).vm.$attrs.open).toBe(true)
    await w.find('#cancel-btn').trigger('click')
    expect(rows(w)).toHaveLength(0)
    expect(popover(w).vm.$attrs.open).toBe(false)
    expect(addRow(w)).toBeDefined()
  })

  it('submit includes parentId when parent prop provided', async () => {
    const apiFn = vi.fn(() => Promise.resolve([]))
    const w = mountIt({ apiFn, parent: { id: 99 } })
    await addItem(w, 'cat1')
    await w.find('#save-btn').trigger('click')
    await flushPromises()
    expect(apiFn).toHaveBeenCalledWith([{ name: 'cat1', parentId: 99 }])
  })

  it('duplicate check passed to InlineEdit detects duplicates excluding itself', async () => {
    const w = mountIt()
    await addItems(w, ['a', 'a'])
    const check = rows(w)[0].props('checkDuplicate')
    expect(check('a', 'a')).toBe(false)
    expect(check('a', 'zz')).toBe(true)
    expect(check('z', 'a')).toBe(false)
  })

  it('submit failure re-enables the save button and emits nothing', async () => {
    const apiFn = vi.fn(() => Promise.reject(new Error('x')))
    const errorHandler = vi.fn()
    const w = mountIt({ apiFn }, { errorHandler })
    await addItem(w, 'x')
    await w.find('#save-btn').trigger('click')
    await flushPromises()
    expect(errorHandler).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'x' }),
      ...[expect.anything(), expect.anything()]
    )
    expect(w.emitted('submit')).toBeUndefined()
    expect(w.find('#save-btn').attributes('loading')).not.toBe('true')
    expect(rows(w).map((e) => e.text())).toEqual(['x'])
  })
})
