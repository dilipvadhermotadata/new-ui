import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => (n ? `${k}:${n}` : k) }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

const api = vi.hoisted(() => ({
  getNoteApi: vi.fn(),
  createNoteApi: vi.fn(),
  updateNoteApi: vi.fn(),
  deleteNoteApi: vi.fn(),
}))
vi.mock('../api', () => api)

import NotesContainer from '../notes-container.vue'
import PanelNotes from '../panel-notes.vue'

const NOTE = { id: 4, name: 'Call back', description: 'x'.repeat(30), createdBy: 7, createdAt: 123 }
const NoteFormStub = defineComponent({
  name: 'NoteForm',
  props: ['formData'],
  setup: () => () => h('div', { class: 'note-form' }),
})

let wrappers = []
const mountWith = (Comp, props, { items = [NOTE], editingItem = null } = {}) => {
  const crud = crudContainerStub({ items, editingItem })
  const wrapper = mount(Comp, {
    props: { resourceId: 9, moduleName: 'request', ...props },
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        MTooltip: slotStub('MTooltip'),
        NoteForm: NoteFormStub,
        MAffix: defineComponent({
          name: 'MAffix',
          emits: ['change'],
          setup:
            (_, { slots }) =>
            () =>
              h('div', { class: 'affix' }, slots.default?.()),
        }),
      },
    },
  })
  wrappers.push(wrapper)
  return { wrapper, ...crud }
}
const attrOf = (w, key) => w.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs[key]

beforeEach(() => {
  vi.clearAllMocks()
  Object.values(api).forEach((f) => f.mockResolvedValue({ items: [], total: 0 }))
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe.each([
  ['NotesContainer', NotesContainer],
  ['PanelNotes', PanelNotes],
])('%s API wiring', (_name, Comp) => {
  const key = Comp === NotesContainer ? 0 : 1
  it('fetch, create, update and delete are scoped to the record', async () => {
    const { wrapper } = mountWith(Comp, {})
    await attrOf(wrapper, 'fetch-fn')(25, 50)
    expect(api.getNoteApi).toHaveBeenCalledWith('request', 9, 25, 50)
    const draft = { name: 'n' }
    await attrOf(wrapper, 'create-fn')(draft)
    expect(api.createNoteApi.mock.calls[0].slice(0, 2)).toEqual(['request', 9])
    expect(api.createNoteApi.mock.calls[0][2]).toEqual(draft)
    expect(api.createNoteApi.mock.calls[0][2]).not.toBe(draft)
    await attrOf(wrapper, 'update-fn')(NOTE)
    expect(api.updateNoteApi).toHaveBeenCalledWith('request', 9, NOTE)
    await attrOf(wrapper, 'delete-fn')(NOTE)
    expect(api.deleteNoteApi).toHaveBeenCalledWith('request', 9, NOTE)
    expect(key).toBeGreaterThanOrEqual(0)
  })

  it('shows the add / edit form header, submit label and cancel', async () => {
    const add = mountWith(Comp, {}, { editingItem: {} })
    expect(add.wrapper.text()).toContain('add_note')
    expect(add.wrapper.findComponent(NoteFormStub).props('formData')).toEqual({})
    const submitBtn = add.wrapper.findAll('.stub-MButton').find((b) => b.text() === 'add')
    await submitBtn.trigger('click')
    expect(add.spies.submit).toHaveBeenCalled()
    await add.wrapper
      .findAll('.stub-MButton')
      .find((b) => b.text() === 'cancel')
      .trigger('click')
    expect(add.spies.cancel).toHaveBeenCalled()
    const edit = mountWith(Comp, {}, { editingItem: { id: 3 } })
    expect(edit.wrapper.text()).toContain('edit_note')
    expect(edit.wrapper.findAll('.stub-MButton').some((b) => b.text() === 'update')).toBe(true)
  })
})

describe('NotesContainer table', () => {
  it('lists name, creator, description and (when editable) actions', () => {
    const { wrapper } = mountWith(NotesContainer, {})
    expect(
      wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('columns')
        .map((c) => c.key)
    ).toEqual(['name', 'createdBy', 'description', 'actions'])
    expect(wrapper.text()).toContain('Call back')
    expect(wrapper.text()).toContain('dt:123')
    expect(wrapper.find('.stub-FlotoUserDrawer').attributes('user-id')).toBe('7')
  })

  it('drops the actions column when read-only', () => {
    const { wrapper } = mountWith(NotesContainer, { disabled: true })
    expect(
      wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('columns')
        .map((c) => c.key)
    ).not.toContain('actions')
  })

  it('edit and delete act on the row; the name link also edits', async () => {
    const { wrapper, spies } = mountWith(NotesContainer, {})
    await wrapper.find('[aria-label="edit"]').trigger('click')
    expect(spies.edit).toHaveBeenCalledWith(NOTE)
    spies.edit.mockClear()
    await wrapper.find('.resource-link .stub-FlotoAnchorLink').trigger('click')
    expect(spies.edit).toHaveBeenCalledWith(NOTE)
    await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(spies.remove).toHaveBeenCalledWith(NOTE)
  })

  it('read-only disables the row actions', () => {
    const { wrapper } = mountWith(NotesContainer, { disabled: true })
    expect(wrapper.find('[aria-label="edit"]').exists()).toBe(false)
  })

  it('shows the add button, which creates; hidden when read-only', async () => {
    const { wrapper, spies } = mountWith(NotesContainer, {})
    await wrapper.find('#add-note-btn').trigger('click')
    expect(spies.create).toHaveBeenCalled()
    expect(
      mountWith(NotesContainer, { disabled: true }).wrapper.find('#add-note-btn').exists()
    ).toBe(false)
  })

  it('wraps the header in an affix only when stickySearch is on, and pads once pinned', async () => {
    expect(mountWith(NotesContainer, {}).wrapper.find('.affix').exists()).toBe(false)
    const { wrapper } = mountWith(NotesContainer, { stickySearch: true, offsetTop: 40 })
    expect(wrapper.find('.affix').exists()).toBe(true)
    expect(wrapper.find('.pt-2').exists()).toBe(false)
    wrapper.findComponent({ name: 'MAffix' }).vm.$emit('change', true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.pt-2').exists()).toBe(true)
  })

  it('starts new notes from an empty draft', () => {
    const { wrapper } = mountWith(NotesContainer, {})
    expect(attrOf(wrapper, 'default-item')).toEqual({})
  })

  it.each([
    ['no range', { timeRange: undefined }, 0],
    ['open range', { timeRange: { startTime: 1 } }, 0],
    ['2h30m range', { timeRange: { startTime: 0 + 1, endTime: 1 + 150 * 60 * 1000 } }, 'hours'],
  ])('time taken for %s', (_n, item, expected) => {
    const { wrapper } = mountWith(NotesContainer, {})
    const out = wrapper.vm.$.setupState.calculateTimeTaken(item)
    if (expected === 'hours') expect(out).toBe('3 hours:3')
    else expect(out).toBe(expected)
  })
})

describe('PanelNotes cards', () => {
  it('renders each note with author, time and body', () => {
    const { wrapper } = mountWith(PanelNotes, {})
    expect(wrapper.find('.apv2-note-title').text()).toBe('Call back')
    expect(wrapper.find('.apv2-note-time').text()).toBe('dt:123')
    expect(wrapper.find('.apv2-note-body').text()).toBe('x'.repeat(30))
    expect(wrapper.find('.stub-FlotoUserDrawer').attributes('user-id')).toBe('7')
  })

  it('edit and delete act on the note; read-only hides them', async () => {
    const { wrapper, spies } = mountWith(PanelNotes, {})
    await wrapper.find('[aria-label="edit"]').trigger('click')
    expect(spies.edit).toHaveBeenCalledWith(NOTE)
    await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(spies.remove).toHaveBeenCalledWith(NOTE)
    expect(
      mountWith(PanelNotes, { disabled: true }).wrapper.find('.apv2-note-actions').exists()
    ).toBe(false)
  })

  it('lets the sidebar header open the create form', () => {
    const { wrapper, exposed } = mountWith(PanelNotes, {})
    wrapper.vm.openCreateForm()
    expect(exposed.showCreateForm).toHaveBeenCalled()
  })

  it('shows the empty state when there are no notes', () => {
    const { wrapper } = mountWith(PanelNotes, {}, { items: [] })
    expect(wrapper.text()).toContain('no_notes_yet')
  })
})
