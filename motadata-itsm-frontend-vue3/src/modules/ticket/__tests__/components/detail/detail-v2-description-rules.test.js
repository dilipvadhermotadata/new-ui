import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: () => ({
    sidebarWidth: { value: 320 },
    isResizing: { value: false },
    activePanel: { value: 'properties' },
    setActivePanel: vi.fn(),
    startResize: vi.fn(),
  }),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({ changeTypes: { value: [] } }),
  useChangeTypeMethods: () => ({ fetchChangeTypes: vi.fn() }),
}))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => ({ releaseTypes: { value: [] } }),
  useReleaseTypeMethods: () => ({ fetchReleaseTypes: vi.fn() }),
}))
vi.mock('@/composables/useSanitize', () => ({ sanitizeHtml: (v) => v }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/data/attachment', () => ({
  transformAttachment: (a) => ({ ...a }),
}))

import DetailV2 from '@/modules/ticket/components/detail/detail-v2.vue'

const FILES = [{ refFileName: 'a.pdf', realName: 'a.pdf', size: 10 }]
const resource = {
  id: 1,
  statusId: 5,
  name: 'INC-1',
  description: '<p>Form rule QA description</p>',
  fileAttachments: FILES,
}

const ReadMoreStub = {
  name: 'FlotoReadMore',
  template: '<div><slot /></div>',
  methods: { expand() {} },
}

let wrappers = []

function mountDetail(props = {}) {
  const wrapper = shallowMount(DetailV2, {
    props: { resource, updateApi: vi.fn(), ...props },
    global: { stubs: { FlotoReadMore: ReadMoreStub } },
  })
  wrappers.push(wrapper)
  return wrapper
}

const state = (wrapper) => wrapper.vm.$.setupState

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('DetailV2 — form rules on description and attachments', () => {
  it('renders the description when no rule hides it', () => {
    expect(mountDetail().find('.dv2-desc-text').exists()).toBe(true)
  })

  it('hides the description when a rule hides it', () => {
    const wrapper = mountDetail({ hiddenFields: ['description'] })
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(false)
  })

  it('drops the attachment count and list when a rule hides fileAttachments', () => {
    const wrapper = mountDetail({ hiddenFields: ['fileAttachments'] })
    expect(state(wrapper).attachmentCount).toBe(0)
    expect(wrapper.find('.dv2-desc-attachments').exists()).toBe(false)
    state(wrapper).descExpanded = true
    expect(state(wrapper).showDescAttachments).toBe(false)
  })

  it('makes the description attachments read-only when a rule disables fileAttachments', () => {
    const wrapper = mountDetail({
      singleFieldRulesStateFn: (key) => (key === 'fileAttachments' ? { disable: true } : {}),
    })
    expect(state(wrapper).attachmentsDisabled).toBe(true)
  })

  it('keeps attachments removable without a rule', () => {
    expect(state(mountDetail()).attachmentsDisabled).toBe(false)
  })
})
