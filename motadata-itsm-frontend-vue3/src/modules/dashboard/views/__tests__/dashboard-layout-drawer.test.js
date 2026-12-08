import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, defineComponent } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))

const settings = vi.hoisted(() => ({
  settingsFor: vi.fn(),
  hasOverride: vi.fn(),
  applySettings: vi.fn(),
}))

vi.mock('@/modules/dashboard/composables/useDashboardLayoutSettings', async (importOriginal) => ({
  ...(await importOriginal()),
  useDashboardLayoutSettings: () => settings,
}))

import DashboardLayoutDrawer from '../dashboard-layout-drawer.vue'
import { LAYOUT_DEFAULTS } from '../../composables/useDashboardLayoutSettings'

const hide = vi.fn()

const FlotoDrawer = defineComponent({
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  setup(_, { slots }) {
    return () => h('div', [slots.default?.(), slots.actions?.({ hide })])
  },
})

const MButton = defineComponent({
  name: 'MButton',
  emits: ['click'],
  setup(_, { slots, attrs, emit }) {
    return () => h('button', { id: attrs.id, onClick: () => emit('click') }, slots.default?.())
  },
})

const MRadioGroup = defineComponent({
  name: 'MRadioGroup',
  props: ['modelValue', 'options'],
  emits: ['update:modelValue'],
  setup() {
    return () => h('div')
  },
})

const SliderWithValue = defineComponent({
  name: 'SliderWithValue',
  props: ['modelValue', 'min', 'max', 'step', 'marks'],
  emits: ['update:modelValue'],
  setup() {
    return () => h('div')
  },
})

const mountDrawer = (props = {}) =>
  mount(DashboardLayoutDrawer, {
    props: { open: true, dashboardId: 7, ...props },
    global: {
      stubs: { FlotoDrawer, MButton, MRadioGroup, SliderWithValue, FlotoChartWireframe: true },
    },
  })

describe('DashboardLayoutDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    settings.settingsFor.mockReturnValue({ titleSize: 2, hGap: 8, vGap: 10, rowHeight: 150 })
    settings.hasOverride.mockReturnValue(false)
  })

  it('loads the board settings when opened and applies to all by default', () => {
    const wrapper = mountDrawer()
    expect(settings.settingsFor).toHaveBeenCalledWith(7)
    const sliders = wrapper.findAllComponents({ name: 'SliderWithValue' })
    expect(sliders.map((s) => s.props('modelValue'))).toEqual([2, 8, 10, 150])
    expect(wrapper.findComponent({ name: 'MRadioGroup' }).props('modelValue')).toBe(true)
    expect(wrapper.text()).toContain('layout_scope_all_hint')
    expect(wrapper.text()).toContain('apply_to_all_dashboards')
  })

  it('does not read settings while closed', () => {
    mountDrawer({ open: false })
    expect(settings.settingsFor).not.toHaveBeenCalled()
  })

  it('selects the current-dashboard scope when the board has an override', () => {
    settings.hasOverride.mockReturnValue(true)
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'MRadioGroup' }).props('modelValue')).toBe(false)
    expect(wrapper.text()).toContain('layout_scope_current_hint')
    expect(wrapper.text()).toContain('apply')
    expect(wrapper.text()).not.toContain('apply_to_all_dashboards')
  })

  it('exposes scope and slider ranges', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'MRadioGroup' }).props('options')).toEqual([
      { value: true, text: 'all_dashboards' },
      { value: false, text: 'this_dashboard_only' },
    ])
    const [size, , , row] = wrapper.findAllComponents({ name: 'SliderWithValue' })
    expect(size.props()).toMatchObject({
      min: 0,
      max: 2,
      step: 1,
      marks: { 0: 'S', 1: 'M', 2: 'L' },
    })
    expect(row.props()).toMatchObject({ min: 80, max: 240, step: 10 })
  })

  it('mirrors the form values into the preview', async () => {
    const wrapper = mountDrawer()
    const preview = wrapper.find('.grid')
    expect(preview.attributes('style')).toContain('--preview-h-gap: 8px')
    expect(preview.attributes('style')).toContain('--preview-row-height: 190px')
    expect(preview.attributes('style')).toContain('--preview-title-size: 15px')
    await wrapper
      .findAllComponents({ name: 'SliderWithValue' })[1]
      .vm.$emit('update:modelValue', 20)
    expect(wrapper.find('.grid').attributes('style')).toContain('--preview-h-gap: 20px')
  })

  it('resets the form to the defaults', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('#reset-layout-btn').trigger('click')
    const values = wrapper
      .findAllComponents({ name: 'SliderWithValue' })
      .map((s) => s.props('modelValue'))
    expect(values).toEqual([
      LAYOUT_DEFAULTS.titleSize,
      LAYOUT_DEFAULTS.hGap,
      LAYOUT_DEFAULTS.vGap,
      LAYOUT_DEFAULTS.rowHeight,
    ])
  })

  it('cancel hides the drawer without saving', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('#cancel-layout-btn').trigger('click')
    expect(hide).toHaveBeenCalledTimes(1)
    expect(settings.applySettings).not.toHaveBeenCalled()
  })

  it('apply saves the edited values for the chosen scope and hides', async () => {
    const wrapper = mountDrawer()
    await wrapper
      .findAllComponents({ name: 'SliderWithValue' })[3]
      .vm.$emit('update:modelValue', 200)
    await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', false)
    await wrapper.find('#apply-layout-btn').trigger('click')
    expect(settings.applySettings).toHaveBeenCalledWith(
      { titleSize: 2, hGap: 8, vGap: 10, rowHeight: 200 },
      { allDashboards: false, dashboardId: 7 }
    )
    expect(hide).toHaveBeenCalledTimes(1)
  })

  it('re-reads settings when reopened', async () => {
    const wrapper = mountDrawer({ open: false })
    settings.settingsFor.mockReturnValue({ ...LAYOUT_DEFAULTS, rowHeight: 90 })
    await wrapper.setProps({ open: true })
    expect(wrapper.findAllComponents({ name: 'SliderWithValue' })[3].props('modelValue')).toBe(90)
  })

  it('emits update:open false when the drawer hides', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })
})
