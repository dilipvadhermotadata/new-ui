import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const licensed = ref(['request', 'problem', 'change'])
const statuses = {
  requestStatus: ref([{ key: 1, text: 'Open', color: '#0f0' }]),
  problemStatus: ref([{ key: 1, text: 'Identified', color: '#f00' }]),
  changeStatus: ref([]),
}
// Per-module answer; a function returns the promise so a test can hold it open.
let similar = {}

const { getSimilaritiesApi, bulkAddRelationApi, getModuleRoute, resolveRoute } = vi.hoisted(() => ({
  getSimilaritiesApi: vi.fn(),
  bulkAddRelationApi: vi.fn(),
  getModuleRoute: vi.fn((module, page, opts) => ({ name: `${module}.${page}`, ...opts })),
  resolveRoute: vi.fn((route) => ({ href: `/t/${route.name}/${route.params.id}` })),
}))

vi.mock('@/components/similarity-tab/similarity-api', () => ({ getSimilaritiesApi }))
vi.mock('@/components/relation/relation-api', () => ({ bulkAddRelationApi }))
vi.mock('@/state/license', () => ({ useLicenseComputed: () => ({ availableModules: licensed }) }))
vi.mock('@/state/status/helpers', () => ({ useStatusComputed: () => statuses }))
vi.mock('@/modules', () => ({ default: { getModuleRoute } }))
vi.mock('vue-router', () => ({ useRouter: () => ({ resolve: resolveRoute }) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../sidebar-card.vue', () => ({
  default: defineComponent({
    name: 'SidebarCard',
    props: ['title', 'count', 'icon'],
    setup:
      (props, { slots }) =>
      () =>
        h('section', { class: 'card', 'data-count': String(props.count) }, slots.default?.()),
  }),
}))
vi.mock('../suggestion-row.vue', () => ({
  default: defineComponent({
    name: 'SuggestionRow',
    props: ['pill', 'title', 'status', 'author'],
    emits: ['activate'],
    setup:
      (props, { slots, emit }) =>
      () =>
        h('div', { class: 'row', onClick: () => emit('activate') }, [
          h('span', { class: 'pill' }, props.pill),
          h('span', { class: 'title' }, props.title),
          h('span', { class: 'status' }, props.status?.text ?? ''),
          h('span', { class: 'author' }, props.author?.name ?? ''),
          slots.actions?.(),
        ]),
  }),
}))
vi.mock('@/components/detail-empty-state/detail-empty-state.vue', () => ({
  default: defineComponent({
    name: 'DetailEmptyState',
    props: ['title'],
    setup: (props) => () => h('p', { class: 'empty' }, props.title),
  }),
}))

import SimilarTicketsCard from '../similar-tickets-card.vue'

const ticket = (id, extra = {}) => ({
  id,
  name: `REQ-${id}`,
  subject: `Subject ${id}`,
  statusId: 1,
  requesterId: 50 + id,
  requesterName: `User ${id}`,
  ...extra,
})

const deferred = () => {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

const errors = []
// Every live card watches the shared licence ref, so a leftover one would refetch in later tests.
const mounted = []
const mountCard = async (props = {}) => {
  const wrapper = mount(SimilarTicketsCard, {
    props: { resourceId: 7, moduleName: 'request', ...props },
    global: {
      stubs: {
        MTooltip: slotStub('MTooltip'),
        FlotoContentLoader: defineComponent({
          props: ['loading'],
          setup:
            (p, { slots }) =>
            () =>
              h('div', { class: 'loader', 'data-loading': String(p.loading) }, slots.default?.()),
        }),
        MIcon: defineComponent({
          props: ['name', 'spin'],
          setup: (p) => () => h('i', { class: 'icon', 'data-name': p.name }),
        }),
      },
      config: { errorHandler: (e) => errors.push(e) },
    },
  })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const chips = (wrapper) => wrapper.findAll('.st-chip')
const rowPills = (wrapper) => wrapper.findAll('.row .pill').map((n) => n.text())

describe('SimilarTicketsCard', () => {
  beforeEach(() => {
    licensed.value = ['request', 'problem', 'change']
    similar = {
      request: { items: [ticket(1), ticket(2)], total: 12 },
      problem: { items: [ticket(3, { name: 'PRB-3' })], total: 1 },
      change: { items: [], total: 0 },
    }
    errors.length = 0
    getSimilaritiesApi.mockReset()
    getSimilaritiesApi.mockImplementation((_, __, module) => {
      const answer = similar[module]
      return typeof answer === 'function' ? answer() : Promise.resolve(answer)
    })
    bulkAddRelationApi.mockReset().mockResolvedValue({})
    vi.spyOn(window, 'open')
      .mockImplementation(() => null)
      .mockClear()
  })

  afterEach(() => {
    mounted.splice(0).forEach((w) => w.unmount())
    vi.restoreAllMocks()
  })

  describe('loading', () => {
    it('fetches the first 25 matches of every licensed module up front', async () => {
      await mountCard()

      expect(getSimilaritiesApi.mock.calls).toEqual([
        ['request', 7, 'request', undefined, 25, 0],
        ['request', 7, 'problem', undefined, 25, 0],
        ['request', 7, 'change', undefined, 25, 0],
      ])
    })

    it('skips modules the licence does not include', async () => {
      licensed.value = ['request', 'change']
      const wrapper = await mountCard()

      expect(getSimilaritiesApi.mock.calls.map((c) => c[2])).toEqual(['request', 'change'])
      expect(chips(wrapper).map((c) => c.text())).toEqual(['request 12', 'change 0'])
    })

    it('waits for the licence to arrive before fetching', async () => {
      licensed.value = []
      const wrapper = await mountCard()
      expect(getSimilaritiesApi).not.toHaveBeenCalled()
      expect(wrapper.find('.card').exists()).toBe(false)

      licensed.value = ['request']
      await flushPromises()

      expect(getSimilaritiesApi).toHaveBeenCalledTimes(1)
      expect(rowPills(wrapper)).toEqual(['REQ-1', 'REQ-2'])
    })

    // The card only shows once some module has matches, so Problem answers at once
    // and Request is held open to observe the spinner.
    it('keeps the spinner until the newest load finishes', async () => {
      licensed.value = ['request', 'problem']
      const first = deferred()
      similar.request = () => first.promise
      const wrapper = await mountCard()
      expect(wrapper.find('.loader').attributes('data-loading')).toBe('true')

      const second = deferred()
      similar.request = () => second.promise
      wrapper.vm.refresh()
      first.resolve({ items: [ticket(1)], total: 1 })
      await flushPromises()
      // the older answer landing must not end the newer load's spinner
      expect(wrapper.find('.loader').attributes('data-loading')).toBe('true')

      second.resolve({ items: [ticket(9)], total: 1 })
      await flushPromises()
      expect(wrapper.find('.loader').attributes('data-loading')).toBe('false')
    })

    it('refresh drops the cached rows and fetches again', async () => {
      const wrapper = await mountCard()
      similar.request = { items: [ticket(5)], total: 1 }

      wrapper.vm.refresh()
      await flushPromises()

      expect(getSimilaritiesApi).toHaveBeenCalledTimes(6)
      expect(rowPills(wrapper)).toEqual(['REQ-5'])
      expect(wrapper.find('.card').attributes('data-count')).toBe('1')
    })
  })

  describe('visibility', () => {
    it('hides the whole card when no module has a match', async () => {
      similar.request = { items: [], total: 0 }
      similar.problem = { items: [], total: 0 }
      const wrapper = await mountCard()

      expect(wrapper.find('.card').exists()).toBe(false)
    })

    it('treats a failing module as empty and still shows the others', async () => {
      similar.request = () => Promise.reject(new Error('boom'))
      const wrapper = await mountCard()

      expect(chips(wrapper).map((c) => c.text())).toEqual(['request 0', 'problem 1', 'change 0'])
      // Request is selected and has nothing, so the empty state shows
      expect(wrapper.find('.empty').text()).toBe('no_similar_tickets_yet')
      expect(errors).toEqual([])
    })

    it('shows no module chips when only one module is licensed', async () => {
      licensed.value = ['request']
      const wrapper = await mountCard()

      expect(chips(wrapper)).toHaveLength(0)
      expect(rowPills(wrapper)).toEqual(['REQ-1', 'REQ-2'])
    })
  })

  describe('rows', () => {
    it('lists the selected module with pill, subject, status and requester', async () => {
      const wrapper = await mountCard()

      const first = wrapper.find('.row')
      expect(first.find('.pill').text()).toBe('REQ-1')
      expect(first.find('.title').text()).toBe('Subject 1')
      expect(first.find('.status').text()).toBe('Open')
      expect(first.find('.author').text()).toBe('User 1')
      expect(wrapper.find('.card').attributes('data-count')).toBe('12')
    })

    it('counts the rows when the server sends no total', async () => {
      similar.request = { items: [ticket(1), ticket(2)] }
      const wrapper = await mountCard()

      expect(wrapper.find('.card').attributes('data-count')).toBe('2')
    })

    it('switches module from the chips without fetching again', async () => {
      const wrapper = await mountCard()
      expect(chips(wrapper)[0].classes()).toContain('st-chip--active')

      await chips(wrapper)[1].trigger('click')

      expect(chips(wrapper)[1].classes()).toContain('st-chip--active')
      expect(rowPills(wrapper)).toEqual(['PRB-3'])
      // status comes from the selected module's own list
      expect(wrapper.find('.row .status').text()).toBe('Identified')
      expect(wrapper.find('.card').attributes('data-count')).toBe('1')
      expect(getSimilaritiesApi).toHaveBeenCalledTimes(3)
    })

    it('falls back to the first licensed module when Request is not licensed', async () => {
      licensed.value = ['problem', 'change']
      const wrapper = await mountCard()

      expect(chips(wrapper)[0].classes()).toContain('st-chip--active')
      expect(rowPills(wrapper)).toEqual(['PRB-3'])
    })

    it('opens the ticket in a new tab', async () => {
      const wrapper = await mountCard()
      await chips(wrapper)[1].trigger('click')

      await wrapper.find('.row').trigger('click')

      expect(getModuleRoute).toHaveBeenCalledWith('problem', 'view', { params: { id: 3 } })
      expect(window.open).toHaveBeenCalledWith('/t/problem.view/3', '_blank', 'noopener')
    })
  })

  describe('linking', () => {
    const linkButton = (wrapper) => wrapper.find('.row .st-link-btn')

    it('relates the ticket and tells the parent which module changed', async () => {
      const pending = deferred()
      bulkAddRelationApi.mockReturnValue(pending.promise)
      const wrapper = await mountCard({ moduleName: 'change', resourceId: 40 })
      await chips(wrapper)[1].trigger('click')

      await linkButton(wrapper).trigger('click')

      expect(bulkAddRelationApi).toHaveBeenCalledWith('change', 40, 'problem', [3])
      expect(window.open).not.toHaveBeenCalled()
      // busy while the request runs, so a second click can't double-link
      expect(linkButton(wrapper).attributes('disabled')).toBe('true')
      expect(linkButton(wrapper).find('.icon').attributes('data-name')).toBe('spinner')

      pending.resolve({})
      await flushPromises()

      expect(wrapper.emitted('relation-added')).toEqual([['problem']])
      expect(linkButton(wrapper).attributes('disabled')).toBe('false')
      expect(linkButton(wrapper).find('.icon').attributes('data-name')).toBe('link')
    })

    it('re-enables the button and emits nothing when linking fails', async () => {
      bulkAddRelationApi.mockRejectedValue(new Error('denied'))
      const wrapper = await mountCard()

      await linkButton(wrapper).trigger('click')
      await flushPromises()

      expect(wrapper.emitted('relation-added')).toBeUndefined()
      expect(linkButton(wrapper).attributes('disabled')).toBe('false')
      expect(errors.map((e) => e.message)).toEqual(['denied'])
    })

    it('offers no link action when the ticket is read-only', async () => {
      const wrapper = await mountCard({ disabled: true })

      expect(rowPills(wrapper)).toEqual(['REQ-1', 'REQ-2'])
      expect(linkButton(wrapper).exists()).toBe(false)
    })
  })
})
