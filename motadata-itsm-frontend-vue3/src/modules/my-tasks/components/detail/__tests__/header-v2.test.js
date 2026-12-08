import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, resolve: () => ({ href: '/my-tasks/1' }) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (mod, action, opts) => ({ name: `${mod}.${action}`, ...opts }),
  }),
}))
const mockIsPortal = vi.hoisted(() => ({ ref: null }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  mockIsPortal.ref = mockIsPortal.ref || ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: mockIsPortal.ref }) }
})
const mockCanUpdateTask = vi.fn(() => true)
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canUpdateTask: (...a) => mockCanUpdateTask(...a) }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({
    openPanels: { value: [] },
    navigatePanel: vi.fn(),
    panelKey: (id, moduleName) => `${moduleName}:${id}`,
  }),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({}),
}))
vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

import HeaderV2 from '@/modules/my-tasks/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 1, name: 'TA-564', subject: 'Confirm mail flow is restored' }

function mountHeader(props = {}) {
  return mount(HeaderV2, {
    props: {
      resource: baseResource,
      moduleName: 'task',
      ...props,
    },
    slots: {
      'before-title': '<span class="before-slot">back</span>',
      actions: '<span class="actions-slot">actions</span>',
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('MyTaskHeaderV2', () => {
  it('delegates to the shared DetailHeaderV2 with pill/title mapped from resource.name/subject', () => {
    const wrapper = mountHeader()
    const shared = wrapper.findComponent(DetailHeaderV2)
    expect(shared.exists()).toBe(true)
    expect(shared.props('pillText')).toBe('TA-564')
    expect(shared.props('titleText')).toBe('Confirm mail flow is restored')
    expect(shared.props('moduleName')).toBe('task')
  })

  // The task module is registered as 'my-tasks.view' in panel-modules-registry.js,
  // not 'task' (which is only the moduleName constant) — the route name must be
  // pinned explicitly rather than falling back to moduleName.
  it('always passes the literal "my-tasks" route name, independent of moduleName', () => {
    const wrapper = mountHeader()
    expect(wrapper.findComponent(DetailHeaderV2).props('routeName')).toBe('my-tasks')
    expect(wrapper.findComponent(DetailHeaderV2).props('routeAction')).toBe('view')
  })

  it('points the copy link at the support portal route for a requester', () => {
    mockIsPortal.ref.value = true
    try {
      const shared = mountHeader().findComponent(DetailHeaderV2)
      expect(shared.props('routeName')).toBe('support-portal')
      expect(shared.props('routeAction')).toBe('view-task')
    } finally {
      mockIsPortal.ref.value = false
    }
  })

  it('forwards the before-title and actions slots', () => {
    const wrapper = mountHeader()
    expect(wrapper.find('.before-slot').exists()).toBe(true)
    expect(wrapper.find('.actions-slot').exists()).toBe(true)
  })
})

describe('MyTaskHeaderV2 — edit button', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCanUpdateTask.mockReturnValue(true)
  })

  it('pushes the my-tasks edit route for this task', async () => {
    const wrapper = mountHeader({ resource: { ...baseResource, moduleName: 'request' } })
    await wrapper.find('button[aria-label="edit"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith({ name: 'my-tasks.edit', params: { id: 1 } })
    expect(mockCanUpdateTask).toHaveBeenCalledWith('request')
  })

  it('pushes the portal edit route, with moduleName, for a requester', async () => {
    mockIsPortal.ref.value = true
    const wrapper = mountHeader({ resource: { ...baseResource, moduleName: 'project' } })
    await wrapper.find('button[aria-label="edit"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith({
      name: 'support-portal.edit-task',
      params: { id: 1 },
      query: { moduleName: 'project' },
    })
    mockIsPortal.ref.value = false
  })

  it('is hidden when the detail is disabled', () => {
    expect(mountHeader({ disabled: true }).find('button[aria-label="edit"]').exists()).toBe(false)
  })

  it('is hidden without update permission', () => {
    mockCanUpdateTask.mockReturnValue(false)
    expect(mountHeader().find('button[aria-label="edit"]').exists()).toBe(false)
  })
})
