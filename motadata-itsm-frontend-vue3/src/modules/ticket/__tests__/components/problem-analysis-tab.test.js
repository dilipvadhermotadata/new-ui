import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', RELEASE: 'release' },
}))

const work = {
  rootCause: { text: 'rc' },
  symptomps: { text: 's' },
  impact: { text: 'i' },
  workaround: { text: 'w' },
  solution: { text: 'sol' },
}
const getWorkApi = vi.fn(() => Promise.resolve(work))
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: (...args) => getWorkApi(...args),
}))

import ProblemAnalysisTab from '../../components/problem-analysis-tab.vue'
import { clearTicketWorkCache } from '../../composables/useTicketWork'

const stubs = {
  WorkDetail: { template: '<div class="work-detail-stub"><slot name="title" /></div>' },
  DetailSection: {
    props: ['title'],
    template: '<section class="section-stub"><h4>{{ title }}</h4><slot /></section>',
  },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoContentLoader: { template: '<div><slot /></div>' },
}

const mount = (props = {}) =>
  shallowMount(ProblemAnalysisTab, {
    props: { resource: { id: 1 }, ...props },
    global: { stubs },
  })

const state = (w) => w.vm.$.setupState

describe('problem-analysis-tab.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Entries are ref-counted, and shallowMount never unmounts — drop them so
    // each test starts from a cold fetch.
    clearTicketWorkCache()
  })

  it('renders only the Analysis section', () => {
    const titles = mount()
      .findAll('.section-stub h4')
      .map((n) => n.text())
    expect(titles).toEqual(['analysis'])
  })

  it('renders the four analysis work units in reference order', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(state(wrapper).WORK_UNITS.map((u) => u.key)).toEqual([
      'rootCause',
      'symptomps',
      'impact',
      'workaround',
    ])
    expect(wrapper.findAll('.work-detail-stub')).toHaveLength(4)
  })

  it('loads the problem work units and clears loading', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(getWorkApi).toHaveBeenCalledWith('problem', 1)
    expect(state(wrapper).loading).toBe(false)
    expect(state(wrapper).work.rootCause).toEqual({ text: 'rc' })
  })

  it('disables a work unit when a form rule disables it', () => {
    const wrapper = mount({
      singleFieldRulesStateFn: (key) => (key === 'impact' ? { disable: true } : {}),
    })
    expect(state(wrapper).disabledWork('impact')).toBe(true)
    expect(state(wrapper).disabledWork('rootCause')).toBe(false)
  })

  it('disables every work unit when the ticket is read-only', () => {
    const wrapper = mount({ disabled: true })
    expect(state(wrapper).disabledWork('rootCause')).toBe(true)
  })
})
