import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref, nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const groups = ref([])
const updateGroup = vi.fn()

vi.mock('../../../composables/useDashboardGroups', async (importOriginal) => ({
  ...(await importOriginal()),
  useDashboardGroups: () => ({ groups, updateGroup }),
}))

import GroupEditDrawer from '../group-edit-drawer.vue'
import { DEFAULT_GROUP_STYLE } from '../../../composables/useDashboardGroups'

const STYLE = { bg: '#ff0000', size: 24, align: 'left', pad: true, share: 'public' }

const stubs = {
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['cancel', 'submit'],
    template:
      '<div><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" /></div>',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div><slot /></div>',
  },
  FlotoColorSelect: { name: 'FlotoColorSelect', props: ['modelValue'], template: '<span />' },
  MSelect: {
    name: 'MSelect',
    props: ['value', 'options'],
    emits: ['update:value'],
    template: '<span />',
  },
  MRadioGroup: { name: 'MRadioGroup', props: ['modelValue', 'options'], template: '<span />' },
  MButton: { emits: ['click'], template: '<button @click="$emit(\'click\')"><slot /></button>' },
  MTooltip: true,
  MIcon: true,
}

const mountDrawer = (groupId = 'g1') =>
  shallowMount(GroupEditDrawer, { props: { dashboardId: 1, groupId }, global: { stubs } })

const nameItem = (w) => w.findAllComponents({ name: 'FlotoFormItem' })[0]
const sizeSelect = (w) => w.findComponent({ name: 'MSelect' })
const drawer = (w) => w.findComponent({ name: 'FlotoDrawerForm' })
const btn = (w, id) => w.find(`#${id}`)

describe('GroupEditDrawer', () => {
  beforeEach(() => {
    updateGroup.mockClear()
    groups.value = [{ id: 'g1', name: 'Ops', style: { ...STYLE } }]
  })

  it('stays closed when no group is being edited', () => {
    const w = mountDrawer(null)
    expect(drawer(w).props('open')).toBe(false)
    expect(w.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(false)
  })

  it('opens with the group name and style loaded into the form', () => {
    const w = mountDrawer()
    expect(drawer(w).props('open')).toBe(true)
    expect(nameItem(w).props('modelValue')).toBe('Ops')
    expect(w.findComponent({ name: 'FlotoColorSelect' }).props('modelValue')).toBe('#ff0000')
    expect(sizeSelect(w).props('value')).toBe(24)
    expect(w.findComponent({ name: 'MRadioGroup' }).props('modelValue')).toBe('left')
  })

  it('offers auto as a string value because MSelect drops a 0', () => {
    const options = sizeSelect(mountDrawer()).props('options')
    expect(options[0]).toEqual({ value: 'auto', label: 'auto' })
    expect(options[1]).toEqual({ value: 16, label: '16px' })
  })

  it('maps auto back to size 0 and previews it without saving', async () => {
    const w = mountDrawer()
    sizeSelect(w).vm.$emit('update:value', 'auto')
    await nextTick()
    expect(sizeSelect(w).props('value')).toBe('auto')
    expect(updateGroup).toHaveBeenLastCalledWith(
      'g1',
      { style: { ...STYLE, size: 0 } },
      { persist: false }
    )
  })

  it('reset puts the default style back', async () => {
    const w = mountDrawer()
    await btn(w, 'reset-group-btn').trigger('click')
    expect(updateGroup).toHaveBeenLastCalledWith(
      'g1',
      { style: { ...DEFAULT_GROUP_STYLE } },
      { persist: false }
    )
  })

  it('cancel restores the original style and closes', async () => {
    const w = mountDrawer()
    sizeSelect(w).vm.$emit('update:value', 72)
    await nextTick()
    await btn(w, 'cancel-group-btn').trigger('click')
    expect(updateGroup).toHaveBeenLastCalledWith('g1', { style: STYLE }, { persist: false })
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('save persists a trimmed new name and the style', async () => {
    const w = mountDrawer()
    nameItem(w).vm.$emit('update:modelValue', '  Infra  ')
    await nextTick()
    await btn(w, 'save-group-btn').trigger('click')
    expect(updateGroup).toHaveBeenLastCalledWith('g1', { style: STYLE, name: 'Infra' })
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('save keeps the old name when the field is blank', async () => {
    const w = mountDrawer()
    nameItem(w).vm.$emit('update:modelValue', '   ')
    sizeSelect(w).vm.$emit('update:value', 56)
    await nextTick()
    updateGroup.mockClear()
    await btn(w, 'save-group-btn').trigger('click')
    expect(updateGroup).toHaveBeenCalledWith('g1', { style: { ...STYLE, size: 56 } })
  })

  it('save with nothing changed only closes', async () => {
    const w = mountDrawer()
    await btn(w, 'save-group-btn').trigger('click')
    expect(updateGroup).not.toHaveBeenCalled()
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('closing after a save does not undo the saved style', async () => {
    const w = mountDrawer()
    sizeSelect(w).vm.$emit('update:value', 88)
    await nextTick()
    drawer(w).vm.$emit('submit')
    updateGroup.mockClear()
    drawer(w).vm.$emit('cancel')
    expect(updateGroup).not.toHaveBeenCalled()
  })

  it('switching to another group reloads the form from that group', async () => {
    groups.value.push({ id: 'g2', name: 'Net', style: { align: 'center' } })
    const w = mountDrawer()
    await w.setProps({ groupId: 'g2' })
    expect(nameItem(w).props('modelValue')).toBe('Net')
    expect(sizeSelect(w).props('value')).toBe('auto')
  })
})
