import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    ___t: (k) => k,
    __tc: (k) => k,
  }),
}))

import WorkflowToolbar from '../WorkflowToolbar.vue'

function createWrapper(canvasCtxOverrides = {}) {
  const canvasContext = {
    zoom: 1,
    ...canvasCtxOverrides,
  }
  return shallowMount(WorkflowToolbar, {
    global: {
      provide: { canvasContext },
      stubs: {
        MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
        MIcon: { template: '<i />', props: ['name', 'type', 'size'] },
      },
    },
  })
}

describe('WorkflowToolbar', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the toolbar container', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.workflow-toolbar').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(WorkflowToolbar.name || WorkflowToolbar.__name).toMatch(/WorkflowToolbar/i)
  })

  it('displays zoom level as percentage', () => {
    const wrapper = createWrapper({ zoom: 0.75 })
    expect(wrapper.find('.zoom-level').text()).toContain('75%')
  })

  it('displays 100% for zoom=1', () => {
    const wrapper = createWrapper({ zoom: 1 })
    expect(wrapper.find('.zoom-level').text()).toContain('100%')
  })

  it('emits zoom-in when zoom-in button is clicked', async () => {
    const wrapper = createWrapper()
    const buttons = wrapper.findAll('button')
    // First button is zoom-in
    await buttons[0].trigger('click')
    expect(wrapper.emitted('zoom-in')).toBeTruthy()
  })

  it('emits zoom-out when zoom-out button is clicked', async () => {
    const wrapper = createWrapper()
    const buttons = wrapper.findAll('button')
    // Third button is zoom-out (after zoom-in and zoom level span)
    await buttons[1].trigger('click')
    expect(wrapper.emitted('zoom-out')).toBeTruthy()
  })

  it('emits reset-zoom event', async () => {
    const wrapper = createWrapper()
    const buttons = wrapper.findAll('button')
    await buttons[2].trigger('click')
    expect(wrapper.emitted('reset-zoom')).toBeTruthy()
  })

  it('emits undo event', async () => {
    const wrapper = createWrapper()
    const buttons = wrapper.findAll('button')
    await buttons[3].trigger('click')
    expect(wrapper.emitted('undo')).toBeTruthy()
  })

  it('emits redo event', async () => {
    const wrapper = createWrapper()
    const buttons = wrapper.findAll('button')
    await buttons[4].trigger('click')
    expect(wrapper.emitted('redo')).toBeTruthy()
  })

  it('renders two toolbar groups', () => {
    const wrapper = createWrapper()
    expect(wrapper.findAll('.toolbar-group').length).toBe(2)
  })
})
