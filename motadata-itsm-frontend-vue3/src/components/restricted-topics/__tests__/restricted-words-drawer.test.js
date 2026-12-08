import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import RestrictedWordsDrawer from '../restricted-words-drawer.vue'

const mountComp = (props = {}) =>
  mount(RestrictedWordsDrawer, {
    props: { open: true, modelValue: ['spam', 'ads'], ...props },
  })

describe('RestrictedWordsDrawer', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes words from modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.words).toEqual(['spam', 'ads'])
  })

  it('filteredWords returns all words when no search', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.filteredWords).toHaveLength(2)
  })

  it('filteredWords filters by search term (case-insensitive)', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.search = 'spam'
    await wrapper.vm.$nextTick()
    expect(state.filteredWords).toHaveLength(1)
    expect(state.filteredWords[0]).toBe('spam')
  })

  it('addNewWord adds empty string to words', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.addNewWord()
    await wrapper.vm.$nextTick()
    expect(state.words).toHaveLength(3)
    expect(state.words[2]).toBe('')
  })

  it('addNewWord clears search term', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.search = 'something'
    state.addNewWord()
    await wrapper.vm.$nextTick()
    expect(state.search).toBe('')
  })

  it('addNewWord does not add when 25 words already exist', async () => {
    const words = Array.from({ length: 25 }, (_, i) => `word${i}`)
    const wrapper = mountComp({ modelValue: words })
    const state = wrapper.vm.$.setupState
    state.addNewWord()
    await wrapper.vm.$nextTick()
    expect(state.words).toHaveLength(25)
  })

  it('removeWord removes the word', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.removeWord('spam')
    await wrapper.vm.$nextTick()
    expect(state.words).not.toContain('spam')
    expect(state.words).toHaveLength(1)
  })

  it('handleSave emits save with filtered words', async () => {
    const wrapper = mountComp({ modelValue: ['spam', '', '  ', 'ads'] })
    const state = wrapper.vm.$.setupState
    state.handleSave()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('save')).toBeTruthy()
    const saved = wrapper.emitted('save')[0][0]
    expect(saved).toContain('spam')
    expect(saved).toContain('ads')
    expect(saved).not.toContain('')
    expect(saved).not.toContain('  ')
  })

  it('handleSave emits update:modelValue', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleSave()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleSave does nothing when all words are empty', async () => {
    const wrapper = mountComp({ modelValue: ['', '   '] })
    const state = wrapper.vm.$.setupState
    state.handleSave()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('save')).toBeFalsy()
  })

  it('handleCancel resets words and emits cancel', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.words.push('new-word')
    state.handleCancel()
    await wrapper.vm.$nextTick()
    expect(state.words).toEqual(['spam', 'ads'])
    expect(wrapper.emitted('cancel')).toBeTruthy()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0][0]).toBe(false)
  })

  it('handleCancel resets search', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.search = 'some query'
    state.handleCancel()
    await wrapper.vm.$nextTick()
    expect(state.search).toBe('')
  })

  it('syncs words when modelValue prop changes', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await wrapper.setProps({ modelValue: ['new1', 'new2', 'new3'] })
    expect(state.words).toEqual(['new1', 'new2', 'new3'])
  })

  it('getActualIndex returns correct index', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.getActualIndex('spam')).toBe(0)
    expect(state.getActualIndex('ads')).toBe(1)
  })
})
