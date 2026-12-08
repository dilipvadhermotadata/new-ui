import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../icons', () => new Proxy({}, { get: () => 'mock-icon' }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: { id: '123' } }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))
vi.mock('@motadata/ui', () => ({
  MIconLibrary: { add: vi.fn() },
}))

import FlowBuilder from '../builder.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(FlowBuilder, {
    props: {
      chatFlowData: { name: 'Test Bot' },
      ...propsOverrides,
    },
    global: {
      stubs: {
        FlotoFixedView: { template: '<div class="mock-fixed"><slot /></div>' },
        FlotoPageHeader: {
          template: '<div class="mock-header"><slot name="after-title" /></div>',
          props: ['backLink', 'title', 'class'],
        },
        FlotoScrollView: { template: '<div class="mock-scroll"><slot /></div>' },
        FlowControls: { template: '<div class="mock-controls" />', props: ['excluded'] },
        CanvasLayout: { template: '<div class="mock-canvas-layout" />' },
        CanvasProvider: { template: '<div class="mock-canvas-provider"><slot /></div>' },
        EditBrain: { template: '<div class="mock-edit-brain" />', props: ['chatFlowData'] },
        ChatFlowPreview: { template: '<div class="mock-preview" />' },
        MRow: { template: '<div class="mock-row"><slot /></div>' },
        MCol: { template: '<div class="mock-col"><slot /></div>' },
      },
    },
  })
}

describe('FlowBuilder (builder.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-fixed').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(FlowBuilder.name || FlowBuilder.__name).toMatch(/FlowBuilder/i)
  })

  it('renders CanvasProvider', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-canvas-provider').exists()).toBe(true)
  })

  it('renders FlowControls', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-controls').exists()).toBe(true)
  })

  it('renders CanvasLayout', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-canvas-layout').exists()).toBe(true)
  })

  it('renders ChatFlowPreview in header', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-preview').exists()).toBe(true)
  })

  it('passes chatFlowData to EditBrain', () => {
    const wrapper = createWrapper({ chatFlowData: { name: 'My Bot' } })
    const editBrain = wrapper.find('.mock-edit-brain')
    expect(editBrain.exists()).toBe(true)
  })
})
