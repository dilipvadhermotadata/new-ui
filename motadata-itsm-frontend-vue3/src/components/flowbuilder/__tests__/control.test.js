import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../icons', () => new Proxy({}, { get: () => 'mock-icon' }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/color', () => ({
  hexToRgbA: vi.fn((hex, alpha) => `rgba(0,0,0,${alpha})`),
}))

import FlowControl from '../control.vue'

function createWrapper(controlOverrides = {}) {
  const control = {
    type: 'text',
    name: 'text_control',
    icon: 'chat-text',
    color: '#009DDC',
    isSystemControl: false,
    ...controlOverrides,
  }
  return shallowMount(FlowControl, {
    props: { control, systemControl: false },
    global: {
      provide: {
        canvasContext: {
          setDragingControl: vi.fn(),
        },
      },
      stubs: {
        MIcon: { template: '<i class="mock-icon" />', props: ['name', 'class'] },
      },
    },
  })
}

describe('FlowControl (control.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the control container', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.control-container').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(FlowControl.name || FlowControl.__name).toMatch(/FlowControl/i)
  })

  it('sets data-field-type attribute', () => {
    const wrapper = createWrapper({ type: 'date' })
    expect(wrapper.find('.control-container').attributes('data-field-type')).toBe('date')
  })

  it('emits control-click on click', async () => {
    const control = { type: 'text', name: 'text', icon: 'chat-text', color: '#009DDC' }
    const wrapper = createWrapper(control)
    await wrapper.find('.control-container').trigger('click')
    expect(wrapper.emitted('control-click')).toBeTruthy()
  })

  it('displays the control name via tc()', () => {
    const wrapper = createWrapper({ name: 'my_control' })
    expect(wrapper.text()).toContain('my_control')
  })

  it('has draggable attribute', () => {
    const wrapper = createWrapper()
    const draggable = wrapper.find('[draggable]')
    expect(draggable.exists()).toBe(true)
  })

  it('calls setDragingControl on dragstart', async () => {
    const setDragingControl = vi.fn()
    const wrapper = shallowMount(FlowControl, {
      props: {
        control: { type: 'text', name: 'text', icon: 'chat-text', color: '#009DDC' },
      },
      global: {
        provide: { canvasContext: { setDragingControl } },
        stubs: { MIcon: { template: '<i />' } },
      },
    })
    await wrapper.find('[draggable]').trigger('dragstart')
    expect(setDragingControl).toHaveBeenCalled()
  })
})
