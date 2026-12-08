import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import NoteActionInput from '../note-action-input.vue'

describe('NoteActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(NoteActionInput, { props: { modelValue: {} } })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads noteName from modelValue', () => {
    const wrapper = mount(NoteActionInput, { props: { modelValue: { noteName: 'Test Note' } } })
    const state = wrapper.vm.$.setupState
    expect(state.noteName).toBe('Test Note')
  })

  it('emits update:modelValue with noteName when set', async () => {
    const wrapper = mount(NoteActionInput, { props: { modelValue: { noteName: '' } } })
    const state = wrapper.vm.$.setupState
    state.noteName = 'New Name'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ noteName: 'New Name' })
  })

  it('reads noteDescription from modelValue', () => {
    const wrapper = mount(NoteActionInput, {
      props: { modelValue: { noteDescription: 'Some description' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.noteDescription).toBe('Some description')
  })

  it('emits update:modelValue with noteDescription when set', async () => {
    const wrapper = mount(NoteActionInput, { props: { modelValue: { noteDescription: '' } } })
    const state = wrapper.vm.$.setupState
    state.noteDescription = 'Updated desc'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      noteDescription: 'Updated desc',
    })
  })

  it('does not lose other modelValue keys when setting noteName', async () => {
    const wrapper = mount(NoteActionInput, {
      props: { modelValue: { noteName: '', extra: true } },
    })
    const state = wrapper.vm.$.setupState
    state.noteName = 'X'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0].extra).toBe(true)
  })

  it('handles undefined modelValue gracefully', () => {
    const wrapper = mount(NoteActionInput, { props: { modelValue: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.noteName).toBeUndefined()
    expect(state.noteDescription).toBeUndefined()
  })
})
