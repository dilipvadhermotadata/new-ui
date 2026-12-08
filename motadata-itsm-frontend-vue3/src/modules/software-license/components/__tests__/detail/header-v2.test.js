import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '/software-license/7' }) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'software-license.view' })) }),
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

import HeaderV2 from '@/modules/software-license/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 7, name: 'LIC-7', displayName: 'Autodesk AutoCAD 2025' }

function mountHeader(props = {}, slots = {}) {
  return mount(HeaderV2, {
    props: {
      resource: baseResource,
      moduleName: 'software_license',
      updateApi: vi.fn(),
      canAllocate: true,
      ...props,
    },
    slots,
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          // The native click falls through to the root; emitting one too doubles it.
          template: '<button :aria-label="ariaLabel" :data-variant="variant"><slot /></button>',
          props: ['ariaLabel', 'variant'],
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

const allocateBtn = (wrapper) => wrapper.find('[data-variant="primary"]')

describe('SoftwareLicenseDetailHeaderV2', () => {
  it('maps the pill and title, and routes under software-license rather than the module name', () => {
    const shared = mountHeader().findComponent(DetailHeaderV2)
    expect(shared.props('pillText')).toBe('LIC-7')
    expect(shared.props('titleText')).toBe('Autodesk AutoCAD 2025')
    expect(shared.props('moduleName')).toBe('software_license')
    expect(shared.props('routeName')).toBe('software-license')
  })

  it('asks the shell to open the edit popover from the edit action', async () => {
    const wrapper = mountHeader()
    await wrapper.find('[aria-label="edit"]').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })

  it('asks the shell to allocate from the primary action', async () => {
    const wrapper = mountHeader()
    expect(allocateBtn(wrapper).text()).toBe('allocate')
    await allocateBtn(wrapper).trigger('click')
    expect(wrapper.emitted('allocate')).toHaveLength(1)
  })

  it('hides Allocate until the tab set has an allocation tab', () => {
    expect(allocateBtn(mountHeader({ canAllocate: false })).exists()).toBe(false)
  })

  it('hides edit and Allocate on a disabled license', () => {
    const wrapper = mountHeader({ disabled: true })
    expect(wrapper.find('[aria-label="edit"]').exists()).toBe(false)
    expect(allocateBtn(wrapper).exists()).toBe(false)
  })

  it('forwards the actions slot into the shared header', () => {
    const wrapper = mountHeader({}, { actions: '<span class="custom-action" />' })
    expect(wrapper.find('.custom-action').exists()).toBe(true)
  })
})
