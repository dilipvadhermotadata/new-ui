import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => String(v) }))
vi.mock('../api', () => ({
  getNoteApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createNoteApi: vi.fn(),
  updateNoteApi: vi.fn(),
  deleteNoteApi: vi.fn(),
}))
vi.mock('../note-form.vue', () => ({ default: { name: 'NoteForm', template: '<div />' } }))

import PanelNotes from '../panel-notes.vue'

describe('PanelNotes — empty state', () => {
  it('renders the detail empty state in the crud container no-data slot', () => {
    const wrapper = mount(PanelNotes, {
      props: { resourceId: 1, moduleName: 'patch_computers' },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="no-data" /></div>',
          },
        },
      },
    })
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('icon')).toBe('lucide-sticky-note')
    expect(empty.props('title')).toBe('no_notes_yet')
    expect(empty.props('subtitle')).toBe('no_notes_yet_subtitle')
  })
})
