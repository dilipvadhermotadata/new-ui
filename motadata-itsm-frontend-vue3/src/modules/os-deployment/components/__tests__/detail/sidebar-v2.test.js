/**
 * Test type: Component
 * Covers: modules/os-deployment/components/detail/sidebar-v2/index.vue and panel-properties.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => `tc:${k}` }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago:${v}` }))

const pinned = ref([])
const togglePin = vi.fn((key) => {
  pinned.value = pinned.value.includes(key)
    ? pinned.value.filter((k) => k !== key)
    : [...pinned.value, key]
})
const usePinnedFields = vi.fn(() => ({
  isPinned: (key) => pinned.value.includes(key),
  togglePin,
}))
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: (...a) => usePinnedFields(...a),
}))
const order = ref([])
const setOrder = vi.fn()
const useCustomizableLayout = vi.fn(() => ({
  order,
  setOrder,
  orderIndex: (key) => {
    const idx = order.value.findIndex((s) => s.key === key)
    return idx === -1 ? 99 : idx
  },
}))
vi.mock('@/composables/useCustomizableLayout', () => ({
  useCustomizableLayout: (...a) => useCustomizableLayout(...a),
}))
vi.mock('@/components/sidebar-v2/panel-layout-footer.vue', () => ({
  default: {
    name: 'PanelLayoutFooter',
    props: ['order', 'sections', 'hints', 'visibleCount'],
    emits: ['save'],
    template: '<div class="footer" />',
  },
}))
vi.mock('@/components/detail-field-row/field-row.vue', () => ({
  default: {
    name: 'FieldRow',
    props: ['label'],
    template: '<div class="row">{{ label }}</div>',
  },
}))

import SidebarV2 from '@/modules/os-deployment/components/detail/sidebar-v2/index.vue'

const stubs = {
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    name: 'MButton',
    props: ['ariaLabel'],
    template: '<button :data-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
  },
  MIcon: { template: '<i />' },
  MInput: {
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="search" />',
  },
  MCollapse: { name: 'MCollapse', template: '<div><slot /></div>' },
  MCollapsePanel: {
    name: 'MCollapsePanel',
    props: ['stableKey'],
    template: '<section :data-key="stableKey"><slot name="header" /><slot /></section>',
  },
}

function mountSidebar(resource = {}, props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: {
        id: 1,
        deploymentType: 'passcode',
        passcode: 'ABC123',
        startTime: 10,
        expiryTime: 20,
        isPasscodeExpired: false,
        createdById: 5,
        createdTime: 1,
        updatedTime: 2,
        ...resource,
      },
      image: { name: 'IMG-1', displayName: 'Win 11' },
      moduleName: 'os_deployment',
      ...props,
    },
    global: { stubs },
  })
}

const sectionRows = (w, key) =>
  w
    .find(`section[data-key="${key}"]`)
    .findAll('.row')
    .map((r) => r.text())

describe('OsDeploymentSidebarV2', () => {
  beforeEach(() => {
    pinned.value = []
    order.value = []
    vi.clearAllMocks()
  })

  it('has a single properties panel named after the deployment', () => {
    const w = mountSidebar()
    expect(w.findAll('[data-panel]').map((b) => b.attributes('data-panel'))).toEqual(['properties'])
    expect(w.find('.sidebar-v2-shell-panel-title').text()).toBe(
      'module_properties:{"module":"tc:deployment"}'
    )
  })

  it('falls back to properties for an unknown persisted panel', () => {
    const w = mountSidebar({}, { activePanel: 'notes' })
    expect(w.findComponent({ name: 'OsDeploymentPanelProperties' }).exists()).toBe(true)
  })

  it('emits panel-change from the rail', async () => {
    const w = mountSidebar()
    await w.find('[data-panel="properties"]').trigger('click')
    expect(w.emitted('panel-change')[0]).toEqual(['properties'])
  })

  it('applies the persisted width', () => {
    const w = mountSidebar({}, { sidebarWidth: 500 })
    expect(w.attributes('style')).toContain('width: 500px')
  })
})

describe('OsDeploymentPanelProperties', () => {
  beforeEach(() => {
    pinned.value = []
    order.value = []
    vi.clearAllMocks()
  })

  // Admin detail pages carry no pin/unpin and no customised layout.
  it('never touches pin or layout preferences, and renders no layout footer', () => {
    const w = mountSidebar()
    expect(usePinnedFields).not.toHaveBeenCalled()
    expect(useCustomizableLayout).not.toHaveBeenCalled()
    expect(w.findComponent({ name: 'PanelLayoutFooter' }).exists()).toBe(false)
    expect(w.find('section[data-key="pinned"]').exists()).toBe(false)
  })

  it('lays out the legacy fields as Key and System Information', () => {
    const w = mountSidebar()
    expect(sectionRows(w, 'key')).toEqual([
      'deployment_type',
      'image_id',
      'image_name',
      'deployment_applies_to',
      'start_date',
      'passcode_expired_in',
      'generated_passcode',
    ])
    expect(sectionRows(w, 'system')).toEqual(['created_time', 'tc:created_by', 'last_updated_date'])
  })

  it('drops the passcode rows for a manual deployment', () => {
    const w = mountSidebar({ deploymentType: 'manual' })
    expect(sectionRows(w, 'key')).not.toContain('generated_passcode')
    expect(sectionRows(w, 'key')).not.toContain('passcode_expired_in')
  })

  it('filters rows by the search box and hides emptied sections', async () => {
    const w = mountSidebar()
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'image')
    expect(sectionRows(w, 'key')).toEqual(['image_id', 'image_name'])
    expect(w.find('section[data-key="system"]').exists()).toBe(false)
  })

  it('keeps Key Information before System Information', () => {
    const w = mountSidebar()
    expect(w.findAll('section').map((sec) => sec.attributes('data-key'))).toEqual(['key', 'system'])
  })
})
