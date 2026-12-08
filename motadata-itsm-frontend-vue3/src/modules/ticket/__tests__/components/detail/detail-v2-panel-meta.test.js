import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

const { setPanelName } = vi.hoisted(() => ({ setPanelName: vi.fn() }))

vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({
    openPanels: { value: [] },
    navigatePanel: vi.fn(),
    panelKey: (id, moduleName) => `${moduleName}:${id}`,
    setPanelName,
  }),
}))

// A settable stand-in for the technician store, so a test can land the list
// after the component has already mounted — which is the case this file exists
// for. Pinia's own getter is a computed returning a lookup fn; same shape here.
vi.mock('@/state/technician/helpers', async () => {
  const { ref } = await import('vue')
  const technician = ref(() => ({}))
  return {
    useTechnicianComputed: () => ({ technician }),
    __loadTechnicians: (users) => {
      technician.value = (id) => users.find((u) => u.id === id) || {}
    },
    __resetTechnicians: () => {
      technician.value = () => ({})
    },
  }
})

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
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: { value: [{ id: 5, name: 'In Progress', color: '#00f' }] },
    changeStatus: { value: [{ id: 7, name: 'In Progress', color: '#0f0', stage: 'build' }] },
  }),
}))
vi.mock('@/utils/status', () => ({
  ticketStageLabel: (moduleName, stage) => (stage === 'build' ? 'Build' : ''),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: { value: [{ id: 2, name: 'P1', color: '#f00' }] } }),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({ changeTypes: { value: [] } }),
  useChangeTypeMethods: () => ({ fetchChangeTypes: vi.fn() }),
}))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => ({ releaseTypes: { value: [] } }),
  useReleaseTypeMethods: () => ({ fetchReleaseTypes: vi.fn() }),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: true } }),
}))
vi.mock('@/composables/useSanitize', () => ({ sanitizeHtml: (v) => v }))
vi.mock('@/utils/copy-to-clipboard', () => ({ copyToClipboard: vi.fn() }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/filters/duration', () => ({ default: () => '1w 4d' }))
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: () => Promise.resolve({ rootCause: {}, workaround: {} }),
}))

import DetailV2 from '@/modules/ticket/components/detail/detail-v2.vue'
import { __loadTechnicians, __resetTechnicians } from '@/state/technician/helpers'

const resource = {
  id: 1,
  name: 'REQ-1',
  subject: 'Printer is offline',
  statusId: 5,
  priorityId: 2,
  technicianId: 42,
}

// Mounted components are tracked and torn down between tests: they share the
// technician ref, so a wrapper left alive would keep republishing into
// setPanelName and the next test would read ITS call as the latest one.
let wrappers = []

const mountDetail = (props = {}) => {
  const wrapper = shallowMount(DetailV2, {
    props: { resource, updateApi: vi.fn(), moduleName: 'request', ...props },
  })
  wrappers.push(wrapper)
  return wrapper
}

const lastMeta = () => setPanelName.mock.calls.at(-1)[4]
const entry = (key) => lastMeta().entries.find((e) => e.key === key)

describe('DetailV2 — split-view tab meta', () => {
  beforeEach(() => {
    setPanelName.mockClear()
    __resetTechnicians()
  })

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers = []
  })

  it('publishes the id, subject and the resolved status/priority chips', () => {
    mountDetail()
    const [id, moduleName, name, subject] = setPanelName.mock.calls.at(-1)
    expect([id, moduleName, name, subject]).toEqual([1, 'request', 'REQ-1', 'Printer is offline'])
    expect(entry('status')).toEqual({ key: 'status', label: 'In Progress', color: '#00f' })
    expect(entry('priority')).toEqual({ key: 'priority', label: 'P1', color: '#f00' })
  })

  // The store is filled by CollaborationContainer on layout mount, so a panel
  // restored from session on a cold load can render before the list arrives.
  it('republishes the assignee when the technician list lands after mount', async () => {
    mountDetail()
    expect(entry('assignee')).toBeUndefined()

    __loadTechnicians([{ id: 42, name: 'Ravi Shah' }])
    await nextTick()

    expect(entry('assignee')).toEqual({ key: 'assignee', label: 'Ravi Shah', user: true })
  })

  it('names the stage before the status on a change', () => {
    mountDetail({ moduleName: 'change', resource: { ...resource, statusId: 7 } })
    expect(entry('status')).toEqual({ key: 'status', label: 'Build: In Progress', color: '#0f0' })
  })

  it('says Unassigned, not nothing, when the ticket has no technician', async () => {
    __loadTechnicians([{ id: 42, name: 'Ravi Shah' }])
    mountDetail({ resource: { ...resource, technicianId: null } })
    await nextTick()
    expect(entry('assignee')).toEqual({ key: 'assignee', label: 'unassigned', user: true })
  })
})
