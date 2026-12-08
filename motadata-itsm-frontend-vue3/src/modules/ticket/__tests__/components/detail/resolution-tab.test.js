import { describe, it, expect, beforeEach, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', RELEASE: 'release' },
}))
vi.mock('@/components/conversation/conversation-types', () => ({
  ConversationType: () => ({
    diagnosis: { name: 'Diagnosis', key: 'diagnosis' },
    solution: { name: 'Solution', key: 'solution' },
  }),
}))

const savedSolution = { text: '<p>Replaced the AP</p>', fileAttachments: [] }
const updateSolutionApi = vi.fn(() => Promise.resolve({ diagnosis: {}, solution: savedSolution }))
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: () => Promise.resolve({ diagnosis: {}, solution: {} }),
  updateDiagnosisApi: vi.fn(() => Promise.resolve({ diagnosis: {}, solution: {} })),
  updateSolutionApi: (...args) => updateSolutionApi(...args),
}))

import ResolutionTab from '@/modules/ticket/components/detail/resolution-tab.vue'

function mountTab(props = {}) {
  return shallowMount(ResolutionTab, {
    props: { resourceId: 1, moduleName: 'problem', ...props },
    global: { stubs: { FlotoContentLoader: { template: '<div><slot /></div>' } } },
  })
}

const state = (w) => w.vm.$.setupState

describe('ResolutionTab', () => {
  beforeEach(() => vi.clearAllMocks())

  it('emits solution-added with the saved unit when the user chose Save & Add to Knowledge', async () => {
    const wrapper = mountTab()
    await flushPromises()
    await state(wrapper).submitWork('solution', { text: 'x', fileAttachments: [] }, true)
    expect(wrapper.emitted('solution-added')).toBeTruthy()
    expect(wrapper.emitted('solution-added')[0][0]).toEqual(savedSolution)
  })

  it('emits solution-added without a payload on a plain save so the parent does not redirect to Knowledge', async () => {
    const wrapper = mountTab()
    await flushPromises()
    await state(wrapper).submitWork('solution', { text: 'x', fileAttachments: [] })
    expect(wrapper.emitted('solution-added')).toBeTruthy()
    expect(wrapper.emitted('solution-added')[0][0]).toBeUndefined()
  })

  it('does not report a diagnosis save as a solution', async () => {
    const wrapper = mountTab({ moduleName: 'request' })
    await flushPromises()
    await state(wrapper).submitWork('diagnosis', { text: 'x', fileAttachments: [] })
    expect(wrapper.emitted('solution-added')).toBeFalsy()
  })

  it('drops the empty-state header when embedded in another tab section', async () => {
    const embedded = mountTab({ embedded: true })
    await flushPromises()
    expect(embedded.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(false)
    expect(embedded.find('.rt-add-more').exists()).toBe(true)

    const standalone = mountTab()
    await flushPromises()
    expect(standalone.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(true)
  })

  it('offers only Solution for a problem, Diagnosis and Solution for a request', async () => {
    const problem = mountTab()
    await flushPromises()
    expect(state(problem).pendingActions.map((a) => a.key)).toEqual(['solution'])

    const request = mountTab({ moduleName: 'request' })
    await flushPromises()
    expect(state(request).pendingActions.map((a) => a.key)).toEqual(['diagnosis', 'solution'])
  })
})
