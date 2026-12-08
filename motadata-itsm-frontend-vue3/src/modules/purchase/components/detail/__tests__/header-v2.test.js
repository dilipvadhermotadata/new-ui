import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '/purchase/view/7' }) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'purchase.edit' })) }),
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

import HeaderV2 from '@/modules/purchase/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 7, name: 'PO-7', displayName: 'HP Blade Server Purchase Order' }

function mountHeader(props = {}) {
  return mount(HeaderV2, {
    props: { resource: baseResource, moduleName: 'purchase', ...props },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
          props: ['ariaLabel'],
        },
        MIcon: { template: '<i />' },
        FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
      },
    },
  })
}

describe('PurchaseDetailHeaderV2', () => {
  // A purchase carries its PO id on `name` and its human title on
  // `displayName` — the inverse of patch/ticket, so the mapping is asserted.
  it('maps the pill to resource.name and the title to resource.displayName', () => {
    const shared = mountHeader().findComponent(DetailHeaderV2)
    expect(shared.props('pillText')).toBe('PO-7')
    expect(shared.props('titleText')).toBe('HP Blade Server Purchase Order')
    expect(shared.props('moduleName')).toBe('purchase')
  })

  it('shows the edit action only while the order is still Generated', () => {
    expect(mountHeader({ purchaseStatus: 'Generated' }).find('[aria-label="edit"]').exists()).toBe(
      true
    )
    expect(mountHeader({ purchaseStatus: 'Ordered' }).find('[aria-label="edit"]').exists()).toBe(
      false
    )
  })

  it('hides the edit action on a disabled (cancelled/closed) purchase', () => {
    const wrapper = mountHeader({ purchaseStatus: 'Generated', disabled: true })
    expect(wrapper.find('[aria-label="edit"]').exists()).toBe(false)
  })

  it('forwards the actions slot into the shared header', () => {
    const wrapper = mount(HeaderV2, {
      props: { resource: baseResource, moduleName: 'purchase' },
      slots: { actions: '<span class="custom-action" />' },
      global: {
        stubs: {
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
          FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
        },
      },
    })
    expect(wrapper.find('.custom-action').exists()).toBe(true)
  })
})
