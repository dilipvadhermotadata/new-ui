import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import GraphSearch from '../graph-search.vue'

// The global MInput stub neither binds props nor emits — this one behaves like
// the real control so the v-model contract is actually exercised.
const stubs = {
  MInput: {
    props: ['modelValue', 'placeholder'],
    emits: ['update:modelValue'],
    template: `<div class="m-input" :data-placeholder="placeholder">
      <slot name="prefix" /><input :value="modelValue" /><slot name="suffix" />
    </div>`,
  },
  MIcon: { props: ['name'], template: '<i :data-icon="name" />' },
}

const mountSearch = (props = {}) => mount(GraphSearch, { props, global: { stubs } })

describe('GraphSearch', () => {
  it('shows the search glyph and no clear key while empty', () => {
    const w = mountSearch({ modelValue: '' })
    expect(w.find('[data-icon="search"]').exists()).toBe(true)
    expect(w.find('[data-icon="times"]').exists()).toBe(false)
  })

  it('offers the clear key once there is a term', () => {
    const w = mountSearch({ modelValue: 'kb50' })
    expect(w.find('[data-icon="times"]').exists()).toBe(true)
  })

  it('empties the term when the clear key is pressed', async () => {
    const w = mountSearch({ modelValue: 'kb50' })
    await w.find('[data-icon="times"]').trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([['']])
  })

  it('empties the term on escape', async () => {
    const w = mountSearch({ modelValue: 'kb50' })
    await w.find('.m-input').trigger('keydown.esc')
    expect(w.emitted('update:modelValue')).toEqual([['']])
  })

  it('falls back to the shared placeholder when the host names none', () => {
    expect(mountSearch().find('.m-input').attributes('data-placeholder')).toBe('search')
  })

  it('lets the host override the placeholder', () => {
    const w = mountSearch({ placeholder: 'search_patches' })
    expect(w.find('.m-input').attributes('data-placeholder')).toBe('search_patches')
  })
})
