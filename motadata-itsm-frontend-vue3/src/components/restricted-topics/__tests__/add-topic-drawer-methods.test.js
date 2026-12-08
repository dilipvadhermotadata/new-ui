import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn() }),
}))

const drawerStub = {
  name: 'FlotoDrawerForm',
  props: ['open', 'width'],
  emits: ['cancel', 'submit'],
  template: `<div><slot name="header" /><slot /><slot name="actions" :submit="() => $emit('submit')" :hide="() => $emit('cancel')" :processing="false" /></div>`,
}

import AddTopicDrawer from '../add-topic-drawer.vue'

describe('AddTopicDrawer methods', () => {
  const mountComp = (props = {}) =>
    mount(AddTopicDrawer, {
      props: { open: true, ...props },
      global: { stubs: { FlotoDrawerForm: drawerStub } },
    })

  it('renders in add mode', () => {
    const w = mountComp({ topic: null })
    expect(w.exists()).toBe(true)
  })

  it('renders in edit mode', () => {
    const w = mountComp({ topic: { name: 'A', description: 'B', examplePhrases: ['p'] } })
    expect(w.exists()).toBe(true)
  })

  it('isEditMode is true when topic provided', () => {
    const w = mountComp({ topic: { name: 'X' } })
    expect(w.vm.$.setupState.isEditMode).toBe(true)
  })

  it('isEditMode is false when topic is null', () => {
    const w = mountComp({ topic: null })
    expect(w.vm.$.setupState.isEditMode).toBe(false)
  })

  it('addPhrase appends empty string', () => {
    const w = mountComp({ topic: null })
    const state = w.vm.$.setupState
    state.addPhrase()
    expect(state.formData.examplePhrases).toEqual([''])
    state.addPhrase()
    expect(state.formData.examplePhrases).toEqual(['', ''])
  })

  it('removePhrase removes at index', () => {
    const w = mountComp({ topic: null })
    const state = w.vm.$.setupState
    state.formData.examplePhrases = ['a', 'b', 'c']
    state.removePhrase(1)
    expect(state.formData.examplePhrases).toEqual(['a', 'c'])
  })

  it('handleSubmit emits save with valid phrases and update:open false', async () => {
    const w = mountComp({ topic: null })
    const state = w.vm.$.setupState
    state.formData = {
      name: 'Topic',
      description: 'Definition',
      examplePhrases: ['phrase1', '  phrase2  ', '', null],
    }
    state.handleSubmit()
    await w.vm.$nextTick()
    const saved = w.emitted('save')
    expect(saved).toBeTruthy()
    expect(saved[0][0]).toEqual({
      name: 'Topic',
      description: 'Definition',
      examplePhrases: ['phrase1', 'phrase2'],
    })
    expect(w.emitted('cancel')).toBeTruthy()
    expect(w.emitted('update:open')).toBeTruthy()
  })

  it('handleCancel emits cancel and update:open false', () => {
    const w = mountComp({ topic: null })
    const state = w.vm.$.setupState
    state.handleCancel()
    expect(w.emitted('cancel')).toBeTruthy()
    const upd = w.emitted('update:open')
    expect(upd[upd.length - 1][0]).toBe(false)
  })

  it('watch on open populates formData from topic on edit', async () => {
    const w = mountComp({
      open: false,
      topic: { name: 'T', description: 'D', examplePhrases: ['p1', 'p2'] },
    })
    await w.setProps({ open: true })
    await w.vm.$nextTick()
    const state = w.vm.$.setupState
    expect(state.formData.name).toBe('T')
    expect(state.formData.description).toBe('D')
    expect(state.formData.examplePhrases).toEqual(['p1', 'p2'])
  })

  it('watch on open resets formData when no topic', async () => {
    const w = mountComp({ open: false, topic: null })
    await w.setProps({ open: true })
    await w.vm.$nextTick()
    const state = w.vm.$.setupState
    expect(state.formData).toEqual({ name: '', description: '', examplePhrases: [] })
  })

  it('watch on open uses empty array when examplePhrases not array', async () => {
    const w = mountComp({
      open: false,
      topic: { name: 'X', description: 'Y', examplePhrases: null },
    })
    await w.setProps({ open: true })
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.examplePhrases).toEqual([])
  })
})
