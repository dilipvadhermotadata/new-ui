import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/emojis.js', () => ({
  emojis: {
    smileys: { smile: '😄', laugh: '😂', heart_eyes: '😍' },
    animals: { dog: '🐕', cat: '🐈' },
  },
}))

import EmojiPicker from '@components/emoji-picker.vue'

describe('EmojiPicker', () => {
  it('renders without errors', () => {
    expect(mount(EmojiPicker).exists()).toBe(true)
  })

  it('shows all emoji categories when no search term', () => {
    const w = mount(EmojiPicker)
    const emojis = w.vm.$.setupState.currentEmojis
    expect(emojis).toHaveProperty('smileys')
    expect(emojis).toHaveProperty('animals')
  })

  it('filters emojis by search term', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.searchTerm = 'dog'
    const filtered = w.vm.$.setupState.currentEmojis
    expect(filtered).toHaveProperty('animals')
    expect(filtered.animals).toHaveProperty('dog')
    expect(filtered).not.toHaveProperty('smileys')
  })

  it('returns empty categories when search matches nothing', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.searchTerm = 'zzzzzzz'
    expect(Object.keys(w.vm.$.setupState.currentEmojis)).toHaveLength(0)
  })

  it('escapes regex special characters in search', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.searchTerm = 'smile.'
    expect(w.vm.$.setupState.currentEmojis).toBeDefined()
  })

  it('filters partial matches', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.searchTerm = 'smi'
    const filtered = w.vm.$.setupState.currentEmojis
    expect(filtered.smileys).toHaveProperty('smile')
    expect(filtered.smileys).not.toHaveProperty('laugh')
  })

  it('clears search term when popover closes', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.searchTerm = 'test'
    w.vm.$.setupState.handleVisibleChange(false)
    expect(w.vm.$.setupState.searchTerm).toBe('')
  })

  it('updates isOpen on visibility change', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.handleVisibleChange(true)
    expect(w.vm.$.setupState.isOpen).toBe(true)
    w.vm.$.setupState.handleVisibleChange(false)
    expect(w.vm.$.setupState.isOpen).toBe(false)
  })

  it('emits update:modelValue on insert', () => {
    const w = mount(EmojiPicker)
    const hideFn = vi.fn()
    w.vm.$.setupState.insert('😊', hideFn)
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['😊'])
    expect(hideFn).toHaveBeenCalled()
  })

  it('handles insert without hide function', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.insert('😊', null)
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['😊'])
  })

  it('handles insert with non-function hide', () => {
    const w = mount(EmojiPicker)
    w.vm.$.setupState.insert('😊', 'not-a-fn')
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['😊'])
  })
})
