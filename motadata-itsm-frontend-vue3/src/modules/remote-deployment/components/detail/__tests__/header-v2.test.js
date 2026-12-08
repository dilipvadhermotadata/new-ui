import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { getModuleRoute } = vi.hoisted(() => ({
  getModuleRoute: vi.fn((name, action, opts) => ({ name: `${name}.${action}`, ...opts })),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))

import HeaderV2 from '@/modules/remote-deployment/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 7, name: 'RD-7', displayName: 'March patch rollout' }

function mountHeader(props = {}) {
  return shallowMount(HeaderV2, {
    props: { resource: baseResource, moduleName: 'patch_remote_deployment', ...props },
  })
}

describe('RemoteDeploymentDetailHeaderV2 — identity', () => {
  it('pills the display id and titles the display name', () => {
    const shared = mountHeader().findComponent(DetailHeaderV2)
    expect(shared.props('pillText')).toBe('RD-7')
    expect(shared.props('titleText')).toBe('March patch rollout')
  })

  // The view route is /remote-deployment/:configType/:id, so prev/next and the
  // copyable link both need configType alongside the id.
  it('routes prev/next and copy-link through the module route with configType', () => {
    const shared = mountHeader().findComponent(DetailHeaderV2)
    expect(shared.props('routeName')).toBe('remote-deployment')
    expect(shared.props('routeParams')).toEqual({ configType: 'patch_remote_deployment' })
  })

  it('keeps the page-store getter keyed by the full moduleName', () => {
    const shared = mountHeader().findComponent(DetailHeaderV2)
    expect(shared.props('moduleName')).toBe('patch_remote_deployment')
  })
})

describe('RemoteDeploymentDetailHeaderV2 — deployment type icon', () => {
  it.each([
    ['patch_remote_deployment', 'patch-deployment'],
    ['packages_remote_deployment', 'cube'],
    ['registry_remote_deployment', 'registry-deployment'],
  ])('uses the %s icon in the pill', (moduleName, icon) => {
    expect(mountHeader({ moduleName }).vm.deploymentIcon).toBe(icon)
  })

  it('falls back to the patch icon for an unknown module', () => {
    expect(mountHeader({ moduleName: 'nope' }).vm.deploymentIcon).toBe('patch-deployment')
  })
})

describe('RemoteDeploymentDetailHeaderV2 — edit action', () => {
  it('builds the edit route with both the id and configType', () => {
    const wrapper = mountHeader({ resource: { ...baseResource, remoteDeployStage: 'draft' } })
    expect(wrapper.vm.editRoute).toMatchObject({
      name: 'remote-deployment.edit',
      params: { id: 7, configType: 'patch_remote_deployment' },
    })
  })
})

describe('RemoteDeploymentDetailHeaderV2 — rendered slots', () => {
  const SharedStub = {
    name: 'DetailHeaderV2',
    props: ['resource', 'moduleName', 'routeName', 'routeParams', 'pillText', 'titleText'],
    template:
      '<div><div class="before"><slot name="before-title" /></div><div class="pill"><slot name="pill-prefix" /></div><div class="actions"><slot name="actions" /></div></div>',
  }
  const mountSlots = (props = {}, slots = {}) =>
    mount(HeaderV2, {
      props: { resource: baseResource, moduleName: 'packages_remote_deployment', ...props },
      slots,
      global: {
        stubs: {
          DetailHeaderV2: SharedStub,
          MTooltip: { template: '<div class="tip"><slot name="trigger" /><slot /></div>' },
          FlotoLink: {
            name: 'FlotoLink',
            props: ['to'],
            template: '<a id="edit-btn"><slot /></a>',
          },
          MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
        },
      },
    })

  it('shows the type icon in the pill prefix', () => {
    expect(mountSlots().find('.pill [data-name]').attributes('data-name')).toBe('cube')
  })

  it('shows the edit link to the edit route while the deployment is a draft', () => {
    const wrapper = mountSlots({ resource: { ...baseResource, remoteDeployStage: 'draft' } })
    const link = wrapper.findComponent({ name: 'FlotoLink' })
    expect(link.exists()).toBe(true)
    expect(link.props('to')).toMatchObject({
      name: 'remote-deployment.edit',
      params: { id: 7, configType: 'packages_remote_deployment' },
    })
    expect(wrapper.text()).toContain('edit')
  })

  it.each(['ready_to_deploy', 'in_progress', 'completed'])(
    'hides the edit link once the stage is %s',
    (stage) => {
      const wrapper = mountSlots({ resource: { ...baseResource, remoteDeployStage: stage } })
      expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    }
  )

  it('passes the before-title and actions slots through', () => {
    const wrapper = mountSlots(
      {},
      { 'before-title': '<b class="bt">B</b>', actions: '<b class="ac">A</b>' }
    )
    expect(wrapper.find('.before .bt').text()).toBe('B')
    expect(wrapper.find('.actions .ac').text()).toBe('A')
  })
})
