import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// Stub the shared Print action item so we can assert the props it receives.
vi.mock('@/modules/ticket/components/action-menu-items/print.vue', () => ({
  default: {
    name: 'Print',
    props: {
      supportPortalPrint: { type: Boolean, default: false },
      resourceId: { type: Number, default: undefined },
      resource: { type: Object, default: undefined },
      moduleName: { type: String, default: undefined },
      serviceCatalogId: { type: Number, default: undefined },
    },
    template: '<div class="stub-Print" />',
  },
}))

import ActionMenu from '../action-menu.vue'

// Wrapper/menu components are global; stub them so their slots (which hold <Print>) render.
const stubs = {
  FlotoActionMenuWrapper: {
    name: 'FlotoActionMenuWrapper',
    template: '<div><slot /></div>',
    methods: { updateMenuItems: () => {} },
  },
  MDropdown: {
    name: 'MDropdown',
    template: '<div><slot name="trigger" /><slot name="menu" /></div>',
    methods: { hide: () => {} },
  },
  MMenu: { name: 'MMenu', template: '<div><slot /></div>' },
  MMenuItem: { name: 'MMenuItem', template: '<div><slot /></div>' },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
  MIcon: { name: 'MIcon', template: '<i />' },
}

const mountMenu = (props = {}) =>
  shallowMount(ActionMenu, {
    props: {
      moduleName: props.moduleName ?? 'request',
      resourceId: props.resourceId ?? 1,
      resource: props.resource ?? { name: 'SR-1', serviceCatalogId: 77 },
    },
    global: { stubs },
  })

describe('support-portal/components/action-menu.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountMenu().exists()).toBe(true)
  })

  it('passes serviceCatalogId from resource to the Print action item', () => {
    const print = mountMenu({ resource: { name: 'SR-1', serviceCatalogId: 77 } }).findComponent({
      name: 'Print',
    })
    expect(print.exists()).toBe(true)
    expect(print.props('serviceCatalogId')).toBe(77)
  })

  it('forwards support-portal-print, module-name and resource to Print (no regression)', () => {
    const print = mountMenu({ moduleName: 'request' }).findComponent({ name: 'Print' })
    expect(print.props('supportPortalPrint')).toBe(true)
    expect(print.props('moduleName')).toBe('request')
    expect(print.props('resource')).toMatchObject({ name: 'SR-1' })
  })
})
