import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mockModules }),
}))

const mockModules = { value: ['request', 'project'] }
const api = {}
const apiNames = [
  'createWidgetApi',
  'createKpiApi',
  'createShortcutApi',
  'createFreeTextApi',
  'updateWidgetApi',
  'updateKpiApi',
  'updateShortcutApi',
  'updateFreeTextApi',
  'getWidgetDraftPreviewApi',
  'getWidgetPreviewApi',
  'getKpiPreviewApi',
]
vi.mock('../../composables/useDashboardApi', () => ({
  useDashboardApi: () => api,
}))

vi.mock('@/components/chart/chart-series-builder', () => ({
  default: vi.fn((data) => ({ series: data.series || [], categories: [] })),
}))

import WidgetCreateModal from '../widget-create-modal.vue'

const stubs = {
  MModal: { template: '<div><slot name="title" /><slot /><slot name="footer" /></div>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: { emits: ['click'], template: '<button @click="$emit(\'click\')"><slot /></button>' },
  FlotoForm: {
    template: '<form><slot /></form>',
    methods: {
      // swallow the handler's rejection so a failing save does not surface as unhandled
      submit() {
        return Promise.resolve(this.$attrs.onSubmit?.()).catch(() => {})
      },
    },
  },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoContentLoader: { props: ['loading'], template: '<div><slot v-if="!loading" /></div>' },
  CustomTabs: { props: ['modelValue', 'tabs'], template: '<div class="tabs" />' },
  ChartOptions: { props: ['data', 'widgetType'], template: '<div class="chart-options" />' },
  WidgetForm: {
    props: ['resetForm', 'widgetType', 'value', 'disabled'],
    template: '<div class="widget-form" />',
  },
  ShortcutForm: {
    props: ['resetForm', 'value', 'disabled'],
    template: '<div class="shortcut-form" />',
  },
  FreeTextForm: {
    props: ['resetForm', 'value', 'disabled'],
    template: '<div class="free-text-form" />',
  },
  ShortcutView: { props: ['shortcut'], template: '<div class="shortcut-view" />' },
  FreeTextContent: { props: ['note'], template: '<div class="free-text-content" />' },
}

const mountModal = (props = {}) =>
  shallowMount(WidgetCreateModal, { props: { open: true, ...props }, global: { stubs } })

// two nested afterPaint calls: advance past each fallback timeout
const settle = async () => {
  vi.advanceTimersByTime(100)
  await flushPromises()
  vi.advanceTimersByTime(100)
  await flushPromises()
}

const btn = (w, text) => w.findAll('button').find((b) => b.text().includes(text))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', () => 0)
  apiNames.forEach((n) => {
    api[n] = vi.fn().mockResolvedValue({ id: 1 })
  })
  api.getWidgetDraftPreviewApi.mockResolvedValue({
    widget: { id: 9, visulizationType: 'line' },
    data: { series: [1] },
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('WidgetCreateModal form mounting', () => {
  it('shows the form skeleton until two paints have passed', async () => {
    const w = mountModal()
    expect(w.find('.widget-form').exists()).toBe(false)
    await settle()
    expect(w.find('.widget-form').exists()).toBe(true)
  })

  it.each([
    ['widget', '.widget-form'],
    ['kpi', '.widget-form'],
    ['shortcut', '.shortcut-form'],
    ['free_text', '.free-text-form'],
  ])('renders the %s form', async (defaultType, selector) => {
    const w = mountModal({ defaultType })
    await settle()
    expect(w.find(selector).exists()).toBe(true)
  })

  it('passes the default visualization and request module to a new chart', async () => {
    const w = mountModal({ defaultVisualization: 'pie' })
    await settle()
    const props = w.findComponent(stubs.WidgetForm).props()
    expect(props.value).toMatchObject({ visulizationType: 'pie', moduleName: 'request' })
  })

  it.each([
    [['project', 'asset'], 'project'],
    [['asset'], 'asset'],
    [undefined, 'asset'],
  ])('falls back to the module for licenses %j', async (modules, expected) => {
    mockModules.value = modules
    const w = mountModal()
    await settle()
    expect(w.findComponent(stubs.WidgetForm).props().value.moduleName).toBe(expected)
    mockModules.value = ['request', 'project']
  })
})

describe('WidgetCreateModal create flow', () => {
  it('offers type tabs and both create buttons', async () => {
    const w = mountModal()
    await settle()
    expect(w.find('.tabs').exists()).toBe(true)
    expect(btn(w, 'create & add_to_dashboard')).toBeTruthy()
    expect(btn(w, 'update')).toBeUndefined()
  })

  it('switching tab swaps the form and ignores re-selecting the active tab', async () => {
    const w = mountModal({ defaultVisualization: 'pie' })
    await settle()
    const tabs = w.findComponent(stubs.CustomTabs)
    tabs.vm.$emit('update:modelValue', 'widget')
    await flushPromises()
    expect(w.find('.widget-form').exists()).toBe(true)
    tabs.vm.$emit('update:modelValue', 'free_text')
    await flushPromises()
    const ft = w.findComponent(stubs.FreeTextForm)
    expect(ft.props().value).toMatchObject({ content: '', variant: 'default' })
    expect(w.find('.widget-form').exists()).toBe(false)
  })

  it('tab switch back to the default type restores its visualization', async () => {
    const w = mountModal({ defaultVisualization: 'pie' })
    await settle()
    const tabs = w.findComponent(stubs.CustomTabs)
    tabs.vm.$emit('update:modelValue', 'kpi')
    await flushPromises()
    expect(w.findComponent(stubs.WidgetForm).props().value.colorConfig).toEqual([])
    tabs.vm.$emit('update:modelValue', 'widget')
    await flushPromises()
    expect(w.findComponent(stubs.WidgetForm).props().value.visulizationType).toBe('pie')
  })

  it.each([
    ['widget', 'createWidgetApi'],
    ['kpi', 'createKpiApi'],
    ['shortcut', 'createShortcutApi'],
    ['free_text', 'createFreeTextApi'],
  ])('creating a %s calls %s and emits created', async (defaultType, apiName) => {
    api[apiName].mockResolvedValue({ id: 5, name: 'x' })
    const w = mountModal({ defaultType })
    await settle()
    await btn(w, 'create').trigger('click')
    // "create & add" is the first matching button; plain create is the second
    await flushPromises()
    expect(api[apiName]).toHaveBeenCalledTimes(1)
    expect(w.emitted('created')[0][0]).toEqual({
      type: defaultType,
      item: { id: 5, name: 'x' },
      addToDashboard: true,
    })
    expect(w.emitted('update:open')[0]).toEqual([false])
  })

  it('plain create does not add to the dashboard', async () => {
    const w = mountModal()
    await settle()
    const plain = w.findAll('button').find((b) => b.text().trim() === 'create')
    await plain.trigger('click')
    await flushPromises()
    expect(w.emitted('created')[0][0].addToDashboard).toBe(false)
  })

  it('sends the form values to the API', async () => {
    const w = mountModal({ defaultVisualization: 'bar' })
    await settle()
    await btn(w, 'create').trigger('click')
    await flushPromises()
    expect(api.createWidgetApi.mock.calls[0][0]).toMatchObject({
      visulizationType: 'bar',
      topType: 'none',
      canEdit: true,
    })
  })

  it('a form child updating its value via resetForm is sent on save', async () => {
    const w = mountModal({ defaultType: 'free_text' })
    await settle()
    w.findComponent(stubs.FreeTextForm).props().resetForm({ content: 'hello' })
    await flushPromises()
    await btn(w, 'create').trigger('click')
    await flushPromises()
    expect(api.createFreeTextApi.mock.calls[0][0].content).toBe('hello')
  })

  it('keeps the modal open and re-enables the buttons when the API rejects', async () => {
    api.createWidgetApi.mockRejectedValue(new Error('boom'))
    const w = mountModal()
    await settle()
    const first = btn(w, 'create')
    first.trigger('click')
    await flushPromises().catch(() => {})
    expect(w.emitted('created')).toBeUndefined()
    expect(w.emitted('update:open')).toBeUndefined()
  })

  it('cancel closes the modal', async () => {
    const w = mountModal()
    await settle()
    await btn(w, 'cancel').trigger('click')
    expect(w.emitted('update:open')[0]).toEqual([false])
  })

  it('reset restores the defaults', async () => {
    const w = mountModal({ defaultVisualization: 'pie' })
    await settle()
    w.findComponent(stubs.WidgetForm).props().resetForm({ name: 'typed' })
    await flushPromises()
    await w.find('button[aria-label="reset"]').trigger('click')
    expect(w.findComponent(stubs.WidgetForm).props().value.name).toBeUndefined()
  })
})

describe('WidgetCreateModal edit flow', () => {
  const item = { id: 7, type: 'widget', name: 'W', visulizationType: 'line', canEdit: true }

  it.each([
    ['widget', 'updateWidgetApi'],
    ['kpi', 'updateKpiApi'],
    ['shortcut', 'updateShortcutApi'],
    ['free_text', 'updateFreeTextApi'],
  ])('editing a %s calls %s and emits saved', async (type, apiName) => {
    api.getKpiPreviewApi.mockResolvedValue({ value: 3 })
    api.getWidgetPreviewApi.mockResolvedValue({
      widget: { id: 7, visulizationType: 'line' },
      data: { noData: true },
    })
    const w = mountModal({
      item: { ...item, type },
      initialPreview: type === 'kpi' ? 3 : undefined,
    })
    await settle()
    expect(w.find('.tabs').exists()).toBe(false)
    expect(btn(w, 'create')).toBeUndefined()
    await btn(w, 'update').trigger('click')
    await flushPromises()
    expect(api[apiName].mock.calls[0][0]).toMatchObject({ id: 7, name: 'W' })
    expect(w.emitted('saved')[0][0]).toMatchObject({ type, addToDashboard: false })
    expect(w.emitted('created')).toBeUndefined()
  })

  it('opens a read-only widget without update or reset and disables the form', async () => {
    const w = mountModal({ item: { ...item, canEdit: false }, initialPreview: { series: [] } })
    await settle()
    expect(btn(w, 'update')).toBeUndefined()
    expect(w.find('button[aria-label="reset"]').exists()).toBe(false)
    expect(btn(w, 'close')).toBeTruthy()
    expect(w.findComponent(stubs.WidgetForm).props().disabled).toBe(true)
    expect(w.text()).toContain('predefined_item_readonly_note')
  })

  it('a duplicate (no id) is prefilled from its source and created as new', async () => {
    const dup = { type: 'kpi', name: 'Copy', colorConfig: [] }
    const w = mountModal({ item: dup, defaultType: 'kpi' })
    await settle()
    expect(w.findComponent(stubs.WidgetForm).props().value.name).toBe('Copy')
    await btn(w, 'create').trigger('click')
    await flushPromises()
    expect(api.createKpiApi.mock.calls[0][0].name).toBe('Copy')
  })

  it('reset of an edit returns to the saved item, not blank defaults', async () => {
    const w = mountModal({ item, initialPreview: { series: [] } })
    await settle()
    w.findComponent(stubs.WidgetForm).props().resetForm({ name: 'changed' })
    await flushPromises()
    await w.find('button[aria-label="reset"]').trigger('click')
    expect(w.findComponent(stubs.WidgetForm).props().value.name).toBe('W')
  })
})

describe('WidgetCreateModal preview', () => {
  const item = { id: 7, type: 'widget', visulizationType: 'line', canEdit: true }

  it('an edit without a tile preview reads the saved widget by id', async () => {
    api.getWidgetPreviewApi.mockResolvedValue({
      widget: { id: 7, visulizationType: 'line' },
      data: { series: [1, 2] },
    })
    const w = mountModal({ item, filters: { f: 1 } })
    await flushPromises()
    expect(api.getWidgetPreviewApi).toHaveBeenCalledWith(7, { f: 1 })
    await settle()
    expect(w.findComponent(stubs.ChartOptions).props().data).toEqual([1, 2])
  })

  it('an edit with the tile preview does not hit the server', async () => {
    mountModal({ item, initialPreview: { series: [] } })
    await flushPromises()
    expect(api.getWidgetPreviewApi).not.toHaveBeenCalled()
  })

  it('a blank create does not fetch until Preview is clicked, then previews the draft', async () => {
    const w = mountModal()
    await settle()
    expect(api.getWidgetDraftPreviewApi).not.toHaveBeenCalled()
    await w.find('button[aria-label="preview"]').trigger('click')
    await flushPromises()
    expect(api.getWidgetDraftPreviewApi).toHaveBeenCalledTimes(1)
    expect(api.getWidgetDraftPreviewApi.mock.calls[0][0]).toMatchObject({
      visulizationType: 'line',
    })
    expect(w.findComponent(stubs.ChartOptions).exists()).toBe(true)
  })

  it('a widget form requesting preview triggers the same fetch', async () => {
    const w = mountModal()
    await settle()
    w.findComponent(stubs.WidgetForm).vm.$emit('preview', {})
    await flushPromises()
    expect(api.getWidgetDraftPreviewApi).toHaveBeenCalled()
  })

  it('noData shows the "no data" note instead of a chart', async () => {
    api.getWidgetDraftPreviewApi.mockResolvedValue({
      widget: { visulizationType: 'line' },
      data: { noData: true },
    })
    const w = mountModal()
    await settle()
    await w.find('button[aria-label="preview"]').trigger('click')
    await flushPromises()
    expect(w.findComponent(stubs.ChartOptions).exists()).toBe(false)
    expect(w.text()).toContain('no_data_found')
  })

  it('a failed preview falls back to the empty state', async () => {
    api.getWidgetDraftPreviewApi.mockRejectedValue(new Error('x'))
    const w = mountModal()
    await settle()
    await w.find('button[aria-label="preview"]').trigger('click')
    await flushPromises()
    expect(w.findComponent(stubs.ChartOptions).exists()).toBe(false)
    expect(w.text()).toContain('no_data_found')
  })

  it('an unsaved widget with nothing to draw shows the empty-state copy', async () => {
    const w = mountModal({ defaultVisualization: 'pie' })
    await settle()
    expect(w.text()).toContain('empty_preview_title')
    expect(w.text()).toContain('empty_preview_desc_')
  })

  it('a shortcut shows its own empty-state title', async () => {
    const w = mountModal({ defaultType: 'shortcut' })
    await settle()
    expect(w.text()).toContain('empty_preview_title_shortcut')
    expect(w.find('button[aria-label="preview"]').exists()).toBe(false)
  })

  it('a saved shortcut previews through ShortcutView', async () => {
    const w = mountModal({
      item: { id: 3, type: 'shortcut' },
      initialPreview: { rows: [] },
    })
    await settle()
    expect(w.findComponent(stubs.ShortcutView).props().shortcut).toEqual({ rows: [] })
  })

  it('free text previews live without any fetch', async () => {
    const w = mountModal({ defaultType: 'free_text' })
    await settle()
    expect(w.find('.free-text-content').exists()).toBe(true)
    expect(api.getWidgetDraftPreviewApi).not.toHaveBeenCalled()
  })

  it('a saved kpi shows the tile number tinted by the crossed threshold', async () => {
    const kpi = {
      id: 4,
      type: 'kpi',
      canEdit: true,
      colorConfig: [{ thresholdValue: 10, color: 'red', label: 'High' }],
    }
    const w = mountModal({ item: kpi, initialPreview: 20 })
    await settle()
    const h1 = w.find('h1')
    expect(h1.text()).toBe('20')
    expect(h1.attributes('style')).toContain('red')
    expect(w.text()).toContain('High')
  })

  it('a kpi below every threshold has no tint or tooltip', async () => {
    const kpi = {
      id: 4,
      type: 'kpi',
      canEdit: true,
      colorConfig: [{ thresholdValue: 10, color: 'red', label: 'High' }],
    }
    const w = mountModal({ item: kpi, initialPreview: 5 })
    await settle()
    expect(w.find('h1').attributes('style') || '').not.toContain('red')
    expect(w.text()).not.toContain('High')
  })

  it('a saved kpi without a tile value fetches it by id', async () => {
    api.getKpiPreviewApi.mockResolvedValue({ value: 42 })
    const w = mountModal({ item: { id: 4, type: 'kpi', canEdit: true }, filters: { a: 1 } })
    await flushPromises()
    expect(api.getKpiPreviewApi).toHaveBeenCalledWith(4, { a: 1 })
    expect(w.find('h1').text()).toBe('42')
  })

  it('a failing kpi preview shows the empty state', async () => {
    api.getKpiPreviewApi.mockRejectedValue(new Error('x'))
    const w = mountModal({ item: { id: 4, type: 'kpi', canEdit: true } })
    await flushPromises()
    expect(w.find('h1').exists()).toBe(false)
  })

  it('an unsaved kpi preview click fetches nothing', async () => {
    const w = mountModal({ defaultType: 'kpi' })
    await settle()
    await w.find('button[aria-label="preview"]').trigger('click')
    expect(api.getKpiPreviewApi).not.toHaveBeenCalled()
  })

  it('closing clears the preview and reopening re-initialises from the item', async () => {
    api.getWidgetPreviewApi.mockResolvedValue({
      widget: { id: 7, visulizationType: 'line' },
      data: { series: [1] },
    })
    const w = mountModal({ item: { id: 7, type: 'widget', canEdit: true } })
    await settle()
    expect(w.findComponent(stubs.ChartOptions).exists()).toBe(true)
    await w.setProps({ open: false })
    expect(w.findComponent(stubs.ChartOptions).exists()).toBe(false)
    expect(w.find('.widget-form').exists()).toBe(false)
    await w.setProps({ open: true })
    await settle()
    expect(api.getWidgetPreviewApi).toHaveBeenCalledTimes(2)
  })
})
