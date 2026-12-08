import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '/project/4' }) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'project.view' })) }),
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
vi.mock('@/components/relation/add-relation-action.vue', () => ({
  default: { name: 'AddRelationAction', template: '<div class="add-relation" />' },
}))
const mockIsPortal = vi.hoisted(() => ({ ref: null }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  mockIsPortal.ref = mockIsPortal.ref || ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: mockIsPortal.ref }) }
})

import HeaderV2 from '@/modules/project/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 4, name: 'PRJ-4', displayName: 'motadata' }

const stubs = {
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
    props: ['ariaLabel'],
  },
  MIcon: { template: '<i />' },
}

function mountHeader(props = {}, slots = {}) {
  return mount(HeaderV2, {
    props: { resource: baseResource, moduleName: 'project', ...props },
    slots,
    global: { stubs },
  })
}

describe('ProjectDetailHeaderV2', () => {
  it('maps the pill to resource.name and the title to resource.displayName', () => {
    const shared = mountHeader().findComponent(DetailHeaderV2)
    expect(shared.props('pillText')).toBe('PRJ-4')
    expect(shared.props('titleText')).toBe('motadata')
    expect(shared.props('moduleName')).toBe('project')
  })

  it('hides prev/next on the portal through the shared header', () => {
    expect(mountHeader({ isPortal: true }).findComponent(DetailHeaderV2).props('isPortal')).toBe(
      true
    )
  })

  it('emits edit from the pencil and hides it on a read-only project', () => {
    const wrapper = mountHeader()
    wrapper.find('[aria-label="edit"]').trigger('click')
    expect(wrapper.emitted('edit')).toBeTruthy()
    expect(mountHeader({ disabled: true }).find('[aria-label="edit"]').exists()).toBe(false)
  })

  it('offers Add Relation to technicians only', () => {
    expect(mountHeader().find('.add-relation').exists()).toBe(true)
    expect(mountHeader({ isPortal: true }).find('.add-relation').exists()).toBe(false)
  })

  // The portal page does not pass isPortal, so the route keys off the login.
  it('points the copy link at the support portal route for a requester', () => {
    const technician = mountHeader().findComponent(DetailHeaderV2)
    expect(technician.props('routeName')).toBe('project')
    expect(technician.props('routeAction')).toBe('view')
    mockIsPortal.ref.value = true
    try {
      const portal = mountHeader().findComponent(DetailHeaderV2)
      expect(portal.props('routeName')).toBe('support-portal')
      expect(portal.props('routeAction')).toBe('view-project')
    } finally {
      mockIsPortal.ref.value = false
    }
  })

  it('forwards the actions slot into the shared header', () => {
    const wrapper = mountHeader({}, { actions: '<span class="custom-action" />' })
    expect(wrapper.find('.custom-action').exists()).toBe(true)
  })
})
