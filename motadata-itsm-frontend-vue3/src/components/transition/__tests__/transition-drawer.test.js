import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, opts) => (opts ? `${k}_${JSON.stringify(opts)}` : k), tc: (k) => k }),
}))

vi.mock('../transition-details.vue', () => ({
  default: {
    name: 'TransitionDetails',
    template: '<div class="stub-TransitionDetails" />',
    props: ['transitionType', 'moduleName', 'resourceId', 'fieldName'],
  },
}))

import TransitionDrawer from '../transition-drawer.vue'

describe('TransitionDrawer', () => {
  const defaultProps = {
    moduleName: 'request',
    type: 'status',
    resource: { id: 1, name: 'REQ-001' },
    show: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(TransitionDrawer, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders TransitionDetails for status type', () => {
    const wrapper = mountComponent({ type: 'status', show: true })
    const details = wrapper.findAllComponents({ name: 'TransitionDetails' })
    expect(details.length).toBe(1)
  })

  it('renders two TransitionDetails for assignment type', () => {
    const wrapper = mountComponent({ type: 'assignment', show: true })
    const details = wrapper.findAllComponents({ name: 'TransitionDetails' })
    expect(details.length).toBe(2)
  })

  it('does not render TransitionDetails for status when type is assignment', () => {
    const wrapper = mountComponent({ type: 'assignment', show: true })
    const html = wrapper.html()
    expect(html).not.toContain('transitiontype="status_changed"')
  })

  it('passes correct transitionType for status', () => {
    const wrapper = mountComponent({ type: 'status', show: true })
    const detail = wrapper.findComponent({ name: 'TransitionDetails' })
    expect(detail.props('transitionType')).toBe('status_changed')
  })

  it('emits update:show when drawer hides', async () => {
    const wrapper = mountComponent({ show: true })
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    await drawer.vm.$emit('hide')
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('passes resource id and module name to TransitionDetails', () => {
    const wrapper = mountComponent({ type: 'status', show: true })
    const detail = wrapper.findComponent({ name: 'TransitionDetails' })
    expect(detail.props('resourceId')).toBe(1)
    expect(detail.props('moduleName')).toBe('request')
  })

  const transitionTypesOf = (wrapper) =>
    wrapper.findAllComponents({ name: 'TransitionDetails' }).map((d) => d.props('transitionType'))

  it.each(['change', 'release'])(
    'renders status and stage transitions for %s status drawer',
    (moduleName) => {
      const wrapper = mountComponent({ type: 'status', moduleName, show: true })
      expect(transitionTypesOf(wrapper)).toEqual(['stage_changed', 'status_changed'])
    }
  )

  it('does not render the stage transition for problem', () => {
    const wrapper = mountComponent({ type: 'status', moduleName: 'problem', show: true })
    expect(transitionTypesOf(wrapper)).toEqual(['status_changed'])
    expect(wrapper.findAllComponents({ name: 'MDivider' }).length).toBe(0)
  })

  it('does not render the stage transition for request', () => {
    const wrapper = mountComponent({ type: 'status', moduleName: 'request', show: true })
    expect(transitionTypesOf(wrapper)).toEqual(['status_changed'])
    expect(wrapper.findAllComponents({ name: 'MDivider' }).length).toBe(0)
  })

  it('passes module name and resource id to the stage TransitionDetails', () => {
    const wrapper = mountComponent({ type: 'status', moduleName: 'change', show: true })
    const stage = wrapper
      .findAllComponents({ name: 'TransitionDetails' })
      .find((d) => d.props('transitionType') === 'stage_changed')
    expect(stage.props('moduleName')).toBe('change')
    expect(stage.props('resourceId')).toBe(1)
  })

  it('renders technician transitions for the problem assignment drawer', () => {
    const wrapper = mountComponent({ type: 'assignment', moduleName: 'problem', show: true })
    expect(transitionTypesOf(wrapper)).toEqual(['technician_changed', 'technician_group_changed'])
  })

  it('does not render a stage transition in the change assignment drawer', () => {
    const wrapper = mountComponent({ type: 'assignment', moduleName: 'change', show: true })
    expect(transitionTypesOf(wrapper)).not.toContain('stage_changed')
  })
})
