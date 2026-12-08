import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const { ctl, spies, Stubs } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const { vi } = await import('vitest')
  const ctl = {
    noteFields: [],
    pref: null,
    prefAsRef: true,
    qualified: false,
    selected: [],
  }
  const spies = {
    search: vi.fn(),
    merge: vi.fn(),
    qualifiedCheck: vi.fn(),
    openForm: vi.fn(),
    closeForm: vi.fn(),
    refresh: vi.fn(),
    reset: vi.fn(),
    transformAll: vi.fn(),
    transformOne: vi.fn(),
  }
  const Stubs = {
    List: defineComponent({
      name: 'TicketSelectionList',
      props: ['excludeItemsById', 'fetchFn', 'moduleName'],
      emits: ['selection-change'],
      setup(_, { slots, expose }) {
        expose({ refresh: spies.refresh })
        return () =>
          h(
            'div',
            { class: 'list' },
            slots.default?.({ selectedItemIds: ctl.selected, reset: spies.reset })
          )
      },
    }),
    Notes: defineComponent({
      name: 'NoteRules',
      props: ['createFn'],
      setup(_, { expose }) {
        expose({ openForm: spies.openForm, closeForm: spies.closeForm })
        return () => h('div', { class: 'notes' })
      },
    }),
    Item: defineComponent({
      name: 'RequestItem',
      props: ['request', 'isPrimary', 'moduleName'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: 'item' }, slots.actions?.()),
    }),
  }
  return { ctl, spies, Stubs }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: (...a) => spies.transformAll(...a),
  transformSearchCriteriaForServer: (...a) => spies.transformOne(...a),
}))
vi.mock('../../../../ticket-api', () => ({
  searchTicketsApi: (...a) => spies.search(...a),
  mergeRequestApi: (...a) => spies.merge(...a),
}))
vi.mock('../request-item.vue', () => ({ default: Stubs.Item }))
vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({ default: Stubs.List }))
vi.mock('@/components/note-rules/note-rules.vue', () => ({ default: Stubs.Notes }))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: () => ctl.noteFields,
    getQualifiedFields: () => ({ q: 1 }),
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    getSingleTenantPrefrence: ctl.prefAsRef ? { value: ctl.pref } : ctl.pref,
  }),
}))
vi.mock('../../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: (...a) => {
    spies.qualifiedCheck(...a)
    return ctl.qualified
  },
}))

import Constants from '@/constants'
import Merge from '../merge.vue'

const req = (id) => ({ id, name: `REQ-${id}`, subject: `Subject ${id}` })
const wrappers = []
const mountMerge = async (props = {}) => {
  const w = mount(Merge, {
    props: { selectedItemIds: [1, 2, 3], moduleName: 'request', ...props },
    global: {
      stubs: {
        FlotoDrawer: slotStub('FlotoDrawer'),
        MTooltip: slotStub('MTooltip'),
        MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
        FlotoFormItem: { props: ['modelValue'], template: '<div class="fi" />' },
      },
    },
  })
  wrappers.push(w)
  w.vm.open()
  await flushPromises()
  return w
}
const st = (w) => w.vm.$.setupState
const mergeBtn = (w) => w.find('#merge-btn')

describe('Merge behaviour', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    ctl.noteFields = []
    ctl.pref = null
    ctl.prefAsRef = true
    ctl.qualified = false
    ctl.selected = []
    Object.values(spies).forEach((s) => s.mockReset())
    spies.transformAll.mockImplementation(() => ({ quals: [] }))
    spies.transformOne.mockImplementation((m, q) => ({ transformed: q }))
    spies.search.mockResolvedValue({ items: [req(1), req(2), req(3)] })
    spies.merge.mockResolvedValue({ failed: [] })
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  describe('opening', () => {
    it('searches the selected ids and opens with the first as primary', async () => {
      const w = await mountMerge()
      const [module, criteria, limit, offset] = spies.search.mock.calls[0]
      expect([module, limit, offset]).toEqual([Constants.REQUEST, 3, 0])
      expect(criteria.quals).toEqual([
        {
          transformed: {
            operator: { value: 'in' },
            paramName: 'id',
            value: [1, 2, 3],
            valueType: 'long',
          },
        },
      ])
      expect(w.find('[data-slot="title"]').text()).toBe('merge_request')
      expect(st(w).showDrawer).toBe(true)
      expect(st(w).primary.id).toBe(1)
      expect(st(w).secondary.map((r) => r.id)).toEqual([2, 3])
      expect(st(w).primaryNote).toBe('Request REQ-2, REQ-3 are merged with this request')
      expect(st(w).secondaryNote).toBe('This request is merged with REQ-1 request')
    })

    it('uses the singular verb for one secondary request', async () => {
      spies.search.mockResolvedValue({ items: [req(1), req(2)] })
      const w = await mountMerge({ selectedItemIds: [1, 2] })
      expect(st(w).primaryNote).toBe('Request REQ-2 is merged with this request')
    })

    it('searches without an id filter when nothing is selected', async () => {
      await mountMerge({ selectedItemIds: [] })
      expect(spies.transformOne).not.toHaveBeenCalled()
      expect(spies.search.mock.calls[0][2]).toBe(0)
    })

    it('a given default primary keeps every selected request as secondary', async () => {
      const w = await mountMerge({ defautlPrimary: req(9) })
      expect(st(w).primary.id).toBe(9)
      expect(st(w).secondary.map((r) => r.id)).toEqual([1, 2, 3])
      expect(w.findAll('#make-primary-btn')).toHaveLength(0)
    })

    it('triggerAction announces itself and opens', async () => {
      const w = await mountMerge()
      st(w).hide()
      st(w).triggerAction()
      await flushPromises()
      expect(w.emitted('trigger')).toHaveLength(1)
      expect(st(w).showDrawer).toBe(true)
    })

    it('hide restores the defaults, closes the drawer and the note form', async () => {
      const w = await mountMerge()
      st(w).secondary = []
      w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      await flushPromises()
      expect(st(w).showDrawer).toBe(false)
      expect(st(w).secondary.map((r) => r.id)).toEqual([2, 3])
      expect(spies.closeForm).toHaveBeenCalled()
    })
  })

  describe('arranging requests', () => {
    it('P swaps a secondary with the primary and rewrites both notes', async () => {
      const w = await mountMerge()
      await w.findAll('#make-primary-btn')[0].trigger('click')
      expect(st(w).primary.id).toBe(2)
      expect(st(w).secondary.map((r) => r.id)).toEqual([1, 3])
      expect(st(w).primaryNote).toBe('Request REQ-1, REQ-3 are merged with this request')
      expect(st(w).secondaryNote).toBe('This request is merged with REQ-2 request')
    })

    it('X removes a secondary, refreshes the picker list and rewrites the note', async () => {
      const w = await mountMerge()
      await w.findAll('.item #cancel-btn')[0].trigger('click')
      expect(st(w).secondary.map((r) => r.id)).toEqual([3])
      expect(st(w).primaryNote).toBe('Request REQ-3 is merged with this request')
      await vi.runAllTimersAsync()
      expect(spies.refresh).toHaveBeenCalled()
    })

    it('excludes primary and secondary requests from the picker list', async () => {
      const w = await mountMerge()
      expect(w.findComponent({ name: 'TicketSelectionList' }).props('excludeItemsById')).toEqual([
        2, 3, 1,
      ])
    })

    it('the picker fetches more requests by search, limit and offset', async () => {
      const w = await mountMerge()
      spies.search.mockClear()
      w.findComponent({ name: 'TicketSelectionList' }).props('fetchFn')(null, { s: 1 }, 20, 40)
      expect(spies.search).toHaveBeenCalledWith(Constants.REQUEST, { s: 1 }, 20, 40)
    })

    it('shows add-to-secondary only with picked tickets and appends them on click', async () => {
      const w = await mountMerge()
      expect(w.find('#add-to-secondary-btn').exists()).toBe(false)
      ctl.selected = [4]
      const w2 = await mountMerge()
      const list = w2.findComponent({ name: 'TicketSelectionList' })
      list.vm.$emit('selection-change', [req(4), req(5)])
      await w2.find('#add-to-secondary-btn').trigger('click')
      expect(st(w2).secondary.map((r) => r.id)).toEqual([2, 3, 4, 5])
      expect(st(w2).primaryNote).toContain('REQ-4, REQ-5')
      await vi.runAllTimersAsync()
      expect(spies.reset).toHaveBeenCalled()
      expect(st(w2).selectedTicketsToMarkAsSecondary).toEqual([])
    })
  })

  describe('merging', () => {
    it('merge is disabled with no secondary requests', async () => {
      spies.search.mockResolvedValue({ items: [req(1)] })
      const w = await mountMerge({ selectedItemIds: [1] })
      expect(mergeBtn(w).attributes('disabled')).toBeDefined()
    })

    it('sends primary, secondary ids and both notes, then closes and reports done', async () => {
      const w = await mountMerge()
      await mergeBtn(w).trigger('click')
      expect(spies.merge).toHaveBeenCalledWith(
        1,
        [2, 3],
        'Request REQ-2, REQ-3 are merged with this request',
        'This request is merged with REQ-1 request',
        null
      )
      await flushPromises()
      expect(w.emitted('done')).toHaveLength(1)
      expect(w.emitted('bulk-update-error')).toBeUndefined()
      expect(st(w).showDrawer).toBe(false)
      expect(st(w).processing).toBe(false)
      expect(spies.closeForm).toHaveBeenCalled()
    })

    it('shows loading while the merge runs', async () => {
      let release
      spies.merge.mockImplementation(() => new Promise((r) => (release = r)))
      const w = await mountMerge()
      await mergeBtn(w).trigger('click')
      expect(st(w).processing).toBe(true)
      release({})
      await flushPromises()
      expect(st(w).processing).toBe(false)
    })

    it('failed merges are reported with the subject and name of known tickets', async () => {
      spies.merge.mockResolvedValue({
        failed: [
          { id: 2, reason: 'x' },
          { id: 99, reason: 'y' },
        ],
      })
      const w = await mountMerge()
      await mergeBtn(w).trigger('click')
      await flushPromises()
      expect(w.emitted('bulk-update-error')[0][0]).toEqual([
        { id: 2, reason: 'x', subject: 'Subject 2', name: 'REQ-2' },
        { id: 99, reason: 'y' },
      ])
      expect(w.emitted('done')).toHaveLength(1)
    })
  })

  describe('required note', () => {
    const setup = (over = {}) => {
      ctl.noteFields = ['statusId']
      ctl.pref = () => 7
      ctl.qualified = true
      Object.assign(ctl, over)
    }

    it('opens the note drawer instead of merging, then merges with the note', async () => {
      setup({ prefAsRef: false })
      const w = await mountMerge()
      await mergeBtn(w).trigger('click')
      expect(spies.openForm).toHaveBeenCalled()
      expect(spies.merge).not.toHaveBeenCalled()
      expect(spies.qualifiedCheck).toHaveBeenCalledWith(
        { statusId: 7 },
        ['statusId'],
        { q: 1 },
        'request'
      )
      w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'why' })
      expect(spies.closeForm).toHaveBeenCalled()
      await mergeBtn(w).trigger('click')
      expect(spies.merge.mock.calls[0][4]).toEqual({ note: 'why' })
    })

    it('reads the preference getter from a ref too', async () => {
      setup()
      ctl.pref = (k) => (k === 'mergeRequestStatusId' ? 8 : null)
      const w = await mountMerge()
      await mergeBtn(w).trigger('click')
      expect(spies.qualifiedCheck.mock.calls[0][0]).toEqual({ statusId: 8 })
    })

    it('ignores a note that was not requested', async () => {
      const w = await mountMerge()
      w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'x' })
      expect(spies.closeForm).not.toHaveBeenCalled()
      expect(st(w).mergeNoteData).toBeNull()
    })

    it.each([
      ['no note fields configured', { noteFields: [] }],
      ['status is not a note field', { noteFields: ['priorityId'] }],
      ['no merge status preference', { pref: null }],
      ['the status does not qualify', { qualified: false }],
    ])('merges directly when %s', async (_, over) => {
      setup(over)
      if ('pref' in over) ctl.pref = over.pref
      const w = await mountMerge()
      await mergeBtn(w).trigger('click')
      expect(spies.openForm).not.toHaveBeenCalled()
      expect(spies.merge).toHaveBeenCalled()
    })

    it('the getter missing on the preference store means no note is required', async () => {
      setup()
      ctl.pref = undefined
      const w = await mountMerge()
      await mergeBtn(w).trigger('click')
      expect(spies.merge).toHaveBeenCalled()
    })
  })
})
