import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const pushFn = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushFn }),
}))

const getModuleRoute = vi.fn((m, n, opts) => ({ name: n, ...opts }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('../../../components/asset-configuration/bulk-actions.vue', () => ({
  default: { name: 'AssetConfiguartionBulkActions', template: '<div />' },
}))
vi.mock('@/modules/remote-deployment/components/bulk-update-error-drawer.vue', () => ({
  // Renders its slot so the alert's trigger label is assertable.
  default: { name: 'AssetConfigurationBulkUpdateErrorDrawer', template: '<div><slot /></div>' },
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))
vi.mock('../../../components/asset-configuration/asset-configuration-form.vue', () => ({
  default: { name: 'AssetConfigurationForm', template: '<div />' },
}))
vi.mock('@/components/data-picker/deployment-policy-picker.vue', () => ({
  default: { name: 'DeploymentPolicyPicker', template: '<div />' },
}))
vi.mock('../../../components/asset-configuration/asset-configuration-archived-drawer.vue', () => ({
  default: { name: 'AssetConfigurationArchivedDrawer', template: '<div />' },
}))

const updateApi = vi.fn(() => Promise.resolve({}))
const deleteApi = vi.fn(() => Promise.resolve())
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  updateApi: (...a) => updateApi(...a),
  deleteApi: (...a) => deleteApi(...a),
}))

const searchAssetConfigurationApi = vi.fn(() => Promise.resolve([]))
vi.mock('../../../api/asset-configuration-api', () => ({
  searchAssetConfigurationApi: (...a) => searchAssetConfigurationApi(...a),
}))

vi.mock('@/filters/datetime', () => ({ default: (x) => `dt:${x}` }))

import List from '../list.vue'

describe('AssetConfiguration List', () => {
  it('mounts', () => {
    const w = shallowMount(List, { props: { moduleName: 'patch' } })
    expect(w.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(List, { props: { moduleName: 'patch' } })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('action')
  })

  it('fetchData passes searchTerm to api', async () => {
    const w = shallowMount(List, { props: { moduleName: 'patch', assetConfigType: 'usb' } })
    w.vm.$.setupState.searchTerm = 'name'
    await w.vm.$.setupState.fetchData(10, 0, {})
    expect(searchAssetConfigurationApi).toHaveBeenCalled()
  })

  it('updateItem calls updateApi', async () => {
    const w = shallowMount(List, { props: { moduleName: 'patch' } })
    await w.vm.$.setupState.updateItem({ id: 1 })
    expect(updateApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteItem calls deleteApi', async () => {
    const w = shallowMount(List, { props: { moduleName: 'patch' } })
    await w.vm.$.setupState.deleteItem({ id: 5 })
    expect(deleteApi).toHaveBeenCalledWith(5, 'patch')
  })

  it('handleCopy pushes router with cloningId', () => {
    pushFn.mockClear()
    const w = shallowMount(List, { props: { moduleName: 'patch' } })
    w.vm.$.setupState.handleCopy({ id: 9 })
    expect(pushFn).toHaveBeenCalled()
    const arg = pushFn.mock.calls[0][0]
    expect(arg.state.cloningId).toBe(9)
  })

  it('handleBulkUpdateErrors stores errors', () => {
    const w = shallowMount(List, { props: { moduleName: 'patch' } })
    w.vm.$.setupState.handleBulkUpdateErrors([{ id: 1 }])
    expect(w.vm.$.setupState.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('fetchData with defaultQualifications uses them', async () => {
    searchAssetConfigurationApi.mockClear()
    const w = shallowMount(List, {
      props: { moduleName: 'patch', defaultQualifications: { quals: ['q1'] } },
    })
    await w.vm.$.setupState.fetchData(10, 0)
    expect(searchAssetConfigurationApi).toHaveBeenCalledWith(
      'patch',
      { quals: ['q1'] },
      10,
      0,
      undefined
    )
  })

  it('renders all slot templates', () => {
    const slotProps = {
      create: vi.fn(),
      refreshList: vi.fn(),
      item: {
        id: 5,
        name: 'a',
        remoteDeployStage: 's',
        deploymentPolicyId: 1,
        totalInstallations: 5,
        installAfterTime: 0,
        expireTime: 100,
        createdById: 99,
      },
      submit: vi.fn(),
      cancel: vi.fn(),
      remove: vi.fn(),
      processing: false,
      resetForm: vi.fn(),
    }
    const stubs = {
      FlotoCrudContainer: {
        template: `
          <div>
            <slot name="add-controls" v-bind="slotProps" />
            <slot name="form-header" v-bind="slotProps" />
            <slot name="form-items" v-bind="slotProps" />
            <slot name="form-actions" v-bind="slotProps" />
            <slot name="before-list" v-bind="slotProps" />
            <slot name="bulk-actions" v-bind="slotProps" />
            <slot name="name" v-bind="slotProps" />
            <slot name="remoteDeployStage" v-bind="slotProps" />
            <slot name="deploymentPolicyId" v-bind="slotProps" />
            <slot name="totalInstallations" v-bind="slotProps" />
            <slot name="installAfterTime" v-bind="slotProps" />
            <slot name="expireTime" v-bind="slotProps" />
            <slot name="createdById" v-bind="slotProps" />
            <slot name="action" v-bind="slotProps" />
          </div>
        `,
        setup() {
          return { slotProps }
        },
      },
    }
    const w = mount(List, { props: { moduleName: 'patch' }, global: { stubs } })
    expect(w.html()).toBeTruthy()
  })

  it('handles bulkUpdateErrors not null to render alert', async () => {
    // before-list holds the alert; the global crud stub renders no slots.
    const stubs = {
      FlotoCrudContainer: { template: '<div><slot name="before-list" /></div>' },
    }
    const w = mount(List, { props: { moduleName: 'patch' }, global: { stubs } })
    expect(w.find('.bulk-update-alert').exists()).toBe(false)

    w.vm.$.setupState.bulkUpdateErrors = [{ id: 1 }, { id: 2 }]
    await w.vm.$nextTick()

    const alert = w.find('.bulk-update-alert')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('bulk_update_error')
    // Drawer trigger is a label now, not the raw error count.
    expect(alert.text()).toContain('view_error_details')
    expect(alert.text()).not.toContain('2')
  })
})

import { h } from 'vue'

describe('AssetConfiguration List header and form slots', () => {
  const refreshList = vi.fn()
  const Crud = {
    name: 'FlotoCrudContainer',
    render() {
      const s = this.$slots
      return h('div', [
        s['add-controls']?.({ refreshList }),
        s['form-header']?.({ item: { id: 3 } }),
        s['form-header']?.({ item: {} }),
        s['form-actions']?.({
          item: { id: 3 },
          submit: this.$attrs.onSubmitX,
          cancel: this.$attrs.onCancelX,
          processing: false,
        }),
        s['action']?.({ item: { id: 8 } }),
        s['bulk-actions']?.({}),
        s.default?.({}),
      ])
    },
  }
  const Header = {
    name: 'FlotoPageHeader',
    props: ['backLink'],
    render() {
      return h('div', [
        this.$slots.title?.(),
        this.$slots['title-append']?.(),
        this.$slots['after-title']?.(),
      ])
    },
  }
  const mountIt = (props = {}) =>
    mount(List, {
      props: { moduleName: 'patch', ...props },
      slots: { default: '<i class="dflt" />' },
      global: {
        stubs: {
          FlotoCrudContainer: Crud,
          FlotoPageHeader: Header,
          FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
          MInput: { name: 'MInput', emits: ['update:modelValue', 'change'], template: '<input />' },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows search input when no searchTitle; typing updates term and change refreshes', async () => {
    const w = mountIt({ allowTitle: true })
    const input = w.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    input.vm.$emit('change')
    expect(w.vm.$.setupState.searchTerm).toBe('abc')
    expect(refreshList).toHaveBeenCalled()
    expect(w.text()).toContain('patch')
    await w.vm.$.setupState.fetchData(5, 0)
    expect(searchAssetConfigurationApi).toHaveBeenLastCalledWith(
      'patch',
      expect.objectContaining({ displayName: 'abc' }),
      5,
      0,
      undefined
    )
  })

  it('shows searchTitle instead of input when given', () => {
    const w = mountIt({ searchTitle: 'Results for x' })
    expect(w.text()).toContain('Results for x')
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(false)
  })

  it('create link targets create-asset-configuration with configType query', () => {
    const w = mountIt()
    expect(getModuleRoute).toHaveBeenCalledWith('asset-management', 'create-asset-configuration', {
      query: { configType: 'patch' },
    })
    expect(w.text()).toContain('create_usb_configuration_deployment')
  })

  it('form header differs for edit and add; duplicate button copies', () => {
    pushFn.mockClear()
    const w = mountIt()
    expect(w.text()).toContain('edit_usb_configuration_deployment')
    expect(w.text()).toContain('add_usb_configuration_deployment')
    w.findAll('button').at(-1).trigger('click')
    expect(pushFn).toHaveBeenCalledWith(expect.objectContaining({ state: { cloningId: 8 } }))
  })

  it('sets assetConfiguration qualification from assetConfigType', async () => {
    const w = mountIt({ assetConfigType: 'usb' })
    await w.vm.$.setupState.fetchData(1, 0)
    expect(searchAssetConfigurationApi.mock.calls.at(-1)[1].assetConfiguration).toBe('usb')
  })
})
