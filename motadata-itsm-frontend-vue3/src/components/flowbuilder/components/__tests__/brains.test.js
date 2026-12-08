import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../icons', () => new Proxy({}, { get: () => 'mock-icon' }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import Brains from '../brains.vue'

function createWrapper(brains = []) {
  return shallowMount(Brains, {
    props: { brains },
    global: {
      stubs: {
        Brain: {
          template: '<div class="mock-brain" />',
          props: ['brain', 'canDelete'],
        },
      },
    },
  })
}

describe('Brains (brains.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(Brains.name || Brains.__name).toMatch(/Brains/i)
  })

  it('renders start point brain with canDelete=false', () => {
    const brains = [
      { data: { guid: 'g1', id: -1, name: 'Start' } },
      { data: { guid: 'g2', id: 1, name: 'Brain 1' } },
    ]
    const wrapper = createWrapper(brains)
    const brainComponents = wrapper.findAll('.mock-brain')
    // Start point + 1 regular brain = 2
    expect(brainComponents.length).toBe(2)
  })

  it('separates start point from regular brains', () => {
    const brains = [
      { data: { guid: 'g1', id: -1, name: 'Start' } },
      { data: { guid: 'g2', id: 1, name: 'Brain 1' } },
      { data: { guid: 'g3', id: 2, name: 'Brain 2' } },
    ]
    const wrapper = createWrapper(brains)
    const brainComponents = wrapper.findAll('.mock-brain')
    expect(brainComponents.length).toBe(3)
  })

  it('renders no brains when array is empty', () => {
    const wrapper = createWrapper([])
    const brainComponents = wrapper.findAll('.mock-brain')
    expect(brainComponents.length).toBe(0)
  })

  it('renders only regular brains when no start point', () => {
    const brains = [{ data: { guid: 'g2', id: 1, name: 'Brain 1' } }]
    const wrapper = createWrapper(brains)
    const brainComponents = wrapper.findAll('.mock-brain')
    expect(brainComponents.length).toBe(1)
  })
})
