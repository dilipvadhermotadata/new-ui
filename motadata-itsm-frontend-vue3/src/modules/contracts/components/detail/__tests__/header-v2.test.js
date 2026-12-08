import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '/contract/7' }) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'contract.view' })) }),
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
  default: {
    name: 'AddRelationAction',
    props: ['moduleName', 'resourceId', 'disabled'],
    template: '<div class="add-relation" />',
  },
}))
vi.mock('../../expiry-reminder-btn.vue', () => ({
  default: {
    name: 'ExpiryReminderBtn',
    props: ['resource', 'updateApi'],
    template: '<div class="expiry-reminder-btn" />',
  },
}))

import HeaderV2 from '@/modules/contracts/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 7, name: 'CON-7', displayName: 'Core Switch AMC' }

const STUBS = {
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
    props: ['ariaLabel'],
    emits: ['click'],
  },
  MIcon: { template: '<i />' },
}

function mountHeader(props = {}, slots = {}) {
  return mount(HeaderV2, {
    props: { resource: baseResource, moduleName: 'contract', updateApi: vi.fn(), ...props },
    slots,
    global: { stubs: STUBS },
  })
}

describe('ContractDetailHeaderV2', () => {
  it('maps the pill to resource.name and the title to resource.displayName', () => {
    const shared = mountHeader().findComponent(DetailHeaderV2)
    expect(shared.props('pillText')).toBe('CON-7')
    expect(shared.props('titleText')).toBe('Core Switch AMC')
    expect(shared.props('moduleName')).toBe('contract')
  })

  it('asks the shell to open the edit popover from the edit action', async () => {
    const wrapper = mountHeader()
    await wrapper.find('[aria-label="edit"]').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })

  it('hides the edit action on a cancelled contract', () => {
    const wrapper = mountHeader({ disabled: true })
    expect(wrapper.find('[aria-label="edit"]').exists()).toBe(false)
  })

  it('carries the shared Add Relation control, disabled with the page', () => {
    expect(mountHeader().findComponent({ name: 'AddRelationAction' }).props('disabled')).toBe(false)
    expect(
      mountHeader({ disabled: true }).findComponent({ name: 'AddRelationAction' }).props('disabled')
    ).toBe(true)
  })

  it('re-emits a relation added from the header control', () => {
    const wrapper = mountHeader()
    wrapper.findComponent({ name: 'AddRelationAction' }).vm.$emit('added', { id: 1 })
    expect(wrapper.emitted('relation-added')[0]).toEqual([{ id: 1 }])
  })

  // A tab on the legacy page; the prototype moves it behind the header bell.
  it('carries the expiry reminder, ahead of edit and even on a cancelled contract', () => {
    const updateApi = vi.fn()
    const btn = mountHeader({ updateApi }).findComponent({ name: 'ExpiryReminderBtn' })
    expect(btn.props('resource')).toEqual(baseResource)
    expect(btn.props('updateApi')).toBe(updateApi)
    const html = mountHeader().html()
    expect(html.indexOf('expiry-reminder-btn')).toBeLessThan(html.indexOf('aria-label="edit"'))
    expect(
      mountHeader({ disabled: true }).findComponent({ name: 'ExpiryReminderBtn' }).exists()
    ).toBe(true)
  })

  it('forwards the actions slot into the shared header', () => {
    const wrapper = mountHeader({}, { actions: '<span class="custom-action" />' })
    expect(wrapper.find('.custom-action').exists()).toBe(true)
  })
})
