import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '/patch/view/20' }) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn() }),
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

import HeaderV2 from '@/modules/patch/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 20, name: 'PATCH-20', title: 'Security Patch', status: 'draft' }

function mountHeader(props = {}) {
  return mount(HeaderV2, {
    props: {
      resource: baseResource,
      moduleName: 'patch',
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
          props: ['ariaLabel'],
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('PatchDetailHeaderV2', () => {
  it('delegates to the shared DetailHeaderV2 with pill/title mapped from resource.name/title', () => {
    const wrapper = mountHeader()
    const shared = wrapper.findComponent(DetailHeaderV2)
    expect(shared.exists()).toBe(true)
    expect(shared.props('pillText')).toBe('PATCH-20')
    expect(shared.props('titleText')).toBe('Security Patch')
    expect(shared.props('moduleName')).toBe('patch')
  })

  it('passes moduleName as the route-name by default', () => {
    const wrapper = mountHeader()
    const shared = wrapper.findComponent(DetailHeaderV2)
    expect(shared.props('routeName')).toBe('patch')
  })

  it('passes the vulnerability-sourced route name when sourceView is vulnerability', () => {
    const wrapper = mountHeader({ sourceView: 'vulnerability' })
    const shared = wrapper.findComponent(DetailHeaderV2)
    expect(shared.props('routeName')).toBe('vulnerability-patch-view')
  })

  it('enables copy-to-clipboard for the ID pill and the detail link, same as ticket', () => {
    const wrapper = mountHeader()
    const shared = wrapper.findComponent(DetailHeaderV2)
    expect(shared.props('copyablePill')).toBe(true)
    expect(shared.props('copyableLink')).toBe(true)
  })

  it('shows its own edit button when the resource is not published', () => {
    const wrapper = mountHeader()
    expect(wrapper.findAll('button').some((b) => b.attributes('aria-label') === 'edit')).toBe(true)
  })

  it('hides the edit button when the resource is published', () => {
    const wrapper = mountHeader({ resource: { ...baseResource, status: 'published' } })
    expect(wrapper.findAll('button').some((b) => b.attributes('aria-label') === 'edit')).toBe(false)
  })

  it('emits edit when the edit button is clicked', async () => {
    const wrapper = mountHeader()
    const editBtn = wrapper.findAll('button').find((b) => b.attributes('aria-label') === 'edit')
    await editBtn.trigger('click')
    expect(wrapper.emitted('edit')).toBeTruthy()
  })
})
