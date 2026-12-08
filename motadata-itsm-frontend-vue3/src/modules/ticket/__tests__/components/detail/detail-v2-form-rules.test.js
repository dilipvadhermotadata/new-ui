import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { getGlobalUserApi } = vi.hoisted(() => ({ getGlobalUserApi: vi.fn() }))

vi.mock('@/modules/users/users-api', () => ({ getGlobalUserApi }))

vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({
    openPanels: { value: [] },
    navigatePanel: vi.fn(),
    panelKey: (id, moduleName) => `${moduleName}:${id}`,
    setPanelName: vi.fn(),
  }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technician: { value: () => ({}) } }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ loggedIn: { value: true }, isPortalLogin: { value: false } }),
}))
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
  useStatusComputed: () => ({ requestStatus: { value: [] } }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: { value: [] } }),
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
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: false } }),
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

const RESOURCE = { id: 1, name: 'REQ-1', subject: 'Printer is offline', requesterId: 11 }

let wrappers = []
let executeFormRules

const mountDetail = (props = {}) => {
  const wrapper = shallowMount(DetailV2, {
    props: {
      resource: RESOURCE,
      updateApi: vi.fn(),
      moduleName: 'request',
      isFormRulesAvailable: true,
      ...props,
    },
    global: {
      provide: {
        formRulesContext: {
          fieldRulesState: {},
          hasTicketFormRules: true,
          hasServiceCatalogFormRules: false,
          executeFormRules,
        },
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

// The requester attributes handed to the rules engine on the most recent run.
const lastRequesterDetails = () => executeFormRules.mock.calls.at(-1)[1].requesterDetails

describe('DetailV2 — handleExecuteFormRules', () => {
  beforeEach(() => {
    executeFormRules = vi.fn()
    getGlobalUserApi.mockReset()
    getGlobalUserApi.mockImplementation((id) => Promise.resolve({ id, name: `user-${id}` }))
  })

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers = []
  })

  it('is exposed to the parent, which calls it through a template ref', () => {
    expect(typeof mountDetail().vm.handleExecuteFormRules).toBe('function')
  })

  it('does nothing when the module has no form rules', async () => {
    const vm = mountDetail({ isFormRulesAvailable: false }).vm
    await vm.handleExecuteFormRules(RESOURCE)
    expect(executeFormRules).not.toHaveBeenCalled()
    expect(getGlobalUserApi).not.toHaveBeenCalled()
  })

  it('does nothing for an empty change set', async () => {
    const vm = mountDetail().vm
    await vm.handleExecuteFormRules({})
    await vm.handleExecuteFormRules(undefined)
    expect(executeFormRules).not.toHaveBeenCalled()
  })

  // Change/Release carry no requester; the rules must still run.
  it('runs the rules without a lookup when the resource has no requester', async () => {
    const vm = mountDetail().vm
    await vm.handleExecuteFormRules({ id: 1, subject: 'x' })
    expect(getGlobalUserApi).not.toHaveBeenCalled()
    expect(executeFormRules).toHaveBeenCalledTimes(1)
    expect(lastRequesterDetails()).toBeUndefined()
  })

  it('fetches the requester once and reuses it for the same id', async () => {
    const vm = mountDetail().vm
    await vm.handleExecuteFormRules({ ...RESOURCE, requesterId: 11 })
    await vm.handleExecuteFormRules({ ...RESOURCE, requesterId: 11, subject: 'edited' })
    expect(getGlobalUserApi).toHaveBeenCalledTimes(1)
    expect(executeFormRules).toHaveBeenCalledTimes(2)
    expect(lastRequesterDetails()).toEqual({ id: 11, name: 'user-11' })
  })

  // The edit modal can reassign the requester. Replaying the cached record would
  // evaluate every requester-conditional rule against the previous user.
  it('re-fetches when the requester changes', async () => {
    const vm = mountDetail().vm
    await vm.handleExecuteFormRules({ ...RESOURCE, requesterId: 11 })
    expect(lastRequesterDetails()).toEqual({ id: 11, name: 'user-11' })

    await vm.handleExecuteFormRules({ ...RESOURCE, requesterId: 22 })
    expect(getGlobalUserApi).toHaveBeenCalledTimes(2)
    expect(getGlobalUserApi).toHaveBeenLastCalledWith(22, { archived: true })
    expect(lastRequesterDetails()).toEqual({ id: 22, name: 'user-22' })
  })

  it('skips the rules rather than running them on a failed lookup', async () => {
    getGlobalUserApi.mockRejectedValueOnce(new Error('boom'))
    const vm = mountDetail().vm
    await vm.handleExecuteFormRules({ ...RESOURCE, requesterId: 11 })
    expect(executeFormRules).not.toHaveBeenCalled()
  })
})
