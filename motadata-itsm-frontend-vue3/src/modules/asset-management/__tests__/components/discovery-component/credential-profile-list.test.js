import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  getCredentialProfileApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteCredentialProfileApi: vi.fn(() => Promise.resolve({ failed: [] })),
  createCredentialProfileApi: vi.fn(() => Promise.resolve({})),
  updateCredentialProfileApi: vi.fn(() => Promise.resolve({})),
  toggleEnableCredentialProfileApi: vi.fn(() => Promise.resolve()),
  restoreCredentialProfileApi: vi.fn(() => Promise.resolve({ failed: [] })),
  deleteSingleCredentialProfileApi: vi.fn(() => Promise.resolve()),
  copyToClipboard: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({ default: { AGENT: 'agent' } }))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'test-id') }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getCredentialProfileApi: apiMocks.getCredentialProfileApi,
  deleteCredentialProfileApi: apiMocks.deleteCredentialProfileApi,
  createCredentialProfileApi: apiMocks.createCredentialProfileApi,
  updateCredentialProfileApi: apiMocks.updateCredentialProfileApi,
  toggleEnableCredentialProfileApi: apiMocks.toggleEnableCredentialProfileApi,
  restoreCredentialProfileApi: apiMocks.restoreCredentialProfileApi,
  deleteSingleCredentialProfileApi: apiMocks.deleteSingleCredentialProfileApi,
}))
vi.mock('@/modules/asset-management/components/discovery-component/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/agent-credential-profile-drawer.vue',
  () => ({ default: { name: 'AgentCredentialProfileForm', template: '<span/>' } })
)
vi.mock('@/utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@/utils/copy-to-clipboard', () => ({ copyToClipboard: apiMocks.copyToClipboard }))

import CredentialProfileList from '@/modules/asset-management/components/discovery-component/credential-profile-list.vue'

// Stub that renders ALL named slots with sample data, so the template inside them is exercised
const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  setup(_, { slots }) {
    return () => {
      const out = []
      const noop = () => {}
      if (slots['add-controls'])
        out.push(slots['add-controls']({ refreshList: noop, create: noop }))
      if (slots['before-list']) out.push(slots['before-list']())
      if (slots['form-header']) out.push(slots['form-header']({ item: { id: 1 } }))
      if (slots['form-items']) out.push(slots['form-items']({ item: {} }))
      if (slots['form-actions'])
        out.push(
          slots['form-actions']({
            submit: noop,
            cancel: noop,
            item: { id: 1 },
            processing: false,
          })
        )
      if (slots['bulk-actions']) out.push(slots['bulk-actions']({ selectedIds: [] }))
      if (slots.disabled) out.push(slots.disabled({ item: { archived: false, disabled: false } }))
      if (slots.description) out.push(slots.description({ item: { description: 'foo' } }))
      if (slots.actions)
        out.push(
          slots.actions({
            item: { archived: false, basicAuth: 'auth', name: 'x', id: 1 },
            remove: noop,
            edit: noop,
          })
        )
      // Also render with archived item to cover the archived branch
      if (slots.actions)
        out.push(
          slots.actions({
            item: { archived: true, basicAuth: null, name: 'y', id: 2 },
            remove: noop,
            edit: noop,
          })
        )
      if (slots.default) out.push(slots.default({}))
      return out
    }
  },
}
const localStubs = {
  FlotoCrudContainer: FlotoCrudContainerStub,
  BulkUpdateErrorDrawer: { name: 'BulkUpdateErrorDrawer', template: '<div><slot /></div>' },
}

const factory = (props = {}) =>
  shallowMount(CredentialProfileList, {
    props,
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('CredentialProfileList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('filterType defaults to undefined', () => {
    expect(factory().vm.filterType).toBeUndefined()
  })

  it('searchTerm defaults to empty string', () => {
    expect(factory().vm.searchTerm).toBe('')
  })

  it('tableColumns has 4 entries', () => {
    expect(factory().vm.tableColumns).toHaveLength(4)
  })

  it('filterOptions has 4 entries', () => {
    expect(factory().vm.filterOptions).toHaveLength(4)
  })

  it('handleFilterChange sets filterType to undefined for all', () => {
    const wrapper = factory()
    const refresh = vi.fn()
    wrapper.vm.handleFilterChange('all', refresh)
    expect(wrapper.vm.filterType).toBeUndefined()
    expect(refresh).toHaveBeenCalled()
  })

  it('handleFilterChange sets filterType for enabled', () => {
    const wrapper = factory()
    wrapper.vm.handleFilterChange('enabled', vi.fn())
    expect(wrapper.vm.filterType).toBe('enabled')
  })

  it('getCredentialProfile passes searchTerm when set', async () => {
    const wrapper = factory({ credentialType: 'agent' })
    wrapper.vm.searchTerm = 'foo'
    wrapper.vm.filterType = 'enabled'
    await wrapper.vm.getCredentialProfile(25, 0)
    expect(apiMocks.getCredentialProfileApi).toHaveBeenCalledWith(
      { name: 'foo', filterType: 'enabled' },
      'agent',
      25,
      0,
      {}
    )
  })

  it('getCredentialProfile passes archived flag when filterType=archived', async () => {
    const wrapper = factory()
    wrapper.vm.filterType = 'archived'
    await wrapper.vm.getCredentialProfile(25, 0)
    const callArg = apiMocks.getCredentialProfileApi.mock.calls.at(-1)
    expect(callArg[4]).toEqual({ archived: true })
  })

  it('updateCredentialProfile passes data through', async () => {
    const wrapper = factory()
    await wrapper.vm.updateCredentialProfile({ id: 1 })
    expect(apiMocks.updateCredentialProfileApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('addCredentialProfile creates then refreshes', async () => {
    const wrapper = factory({ credentialType: 'agent' })
    wrapper.vm.list = { refresh: vi.fn() }
    await wrapper.vm.addCredentialProfile({ name: 'cp' })
    expect(apiMocks.createCredentialProfileApi).toHaveBeenCalledWith({ name: 'cp' }, 'agent')
  })

  it('deleteCredentialProfile uses deleteSingleCredentialProfileApi for AGENT type', async () => {
    const wrapper = factory({ credentialType: 'agent' })
    await wrapper.vm.deleteCredentialProfile({ id: 7 })
    expect(apiMocks.deleteSingleCredentialProfileApi).toHaveBeenCalledWith(7)
  })

  it('deleteCredentialProfile uses bulk API for non-AGENT type', async () => {
    const wrapper = factory({ credentialType: 'wmi' })
    await wrapper.vm.deleteCredentialProfile({ id: 9 })
    expect(apiMocks.deleteCredentialProfileApi).toHaveBeenCalledWith([9])
  })

  it('restoreProfiles calls restore API with id array', async () => {
    const wrapper = factory()
    wrapper.vm.list = { refresh: vi.fn() }
    await wrapper.vm.restoreProfiles(5)
    expect(apiMocks.restoreCredentialProfileApi).toHaveBeenCalledWith([5])
  })

  it('toggleUpdateProfile calls toggle enable API', async () => {
    const wrapper = factory()
    wrapper.vm.list = { refresh: vi.fn() }
    await wrapper.vm.toggleUpdateProfile(3, true)
    expect(apiMocks.toggleEnableCredentialProfileApi).toHaveBeenCalledWith(3, { disabled: true })
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('copiedBaseAuthorization copies basicAuth and sets flag', () => {
    const wrapper = factory()
    wrapper.vm.copiedBaseAuthorization({ basicAuth: 'auth-token' })
    expect(apiMocks.copyToClipboard).toHaveBeenCalledWith('auth-token')
    expect(wrapper.vm.copyBaseAuthorization).toBe(true)
  })

  it('handleKeyDown calls button click on SPACE press', () => {
    const wrapper = factory()
    const click = vi.fn()
    wrapper.vm.buttonRef = { click }
    const event = new KeyboardEvent('keydown', { key: ' ' })
    wrapper.vm.handleKeyDown(event)
    expect(click).toHaveBeenCalled()
  })

  it('handleKeyDown ignores non-keyboard input', () => {
    const wrapper = factory()
    // Pass a non-KeyboardEvent should not throw
    expect(() => wrapper.vm.handleKeyDown({})).not.toThrow()
  })

  it('refresh delegates to list.refresh()', () => {
    const wrapper = factory()
    const refreshSpy = vi.fn()
    wrapper.vm.list = { refresh: refreshSpy }
    wrapper.vm.refresh()
    expect(refreshSpy).toHaveBeenCalled()
  })
})

describe('CredentialProfileList event wiring', () => {
  const refreshList = vi.fn()
  const create = vi.fn()
  const edit = vi.fn()
  const remove = vi.fn()
  const items = {
    active: { id: 1, name: 'a', archived: false, basicAuth: 'tok', disabled: false },
    archived: { id: 2, name: 'b', archived: true, disabled: true },
  }
  const Container = {
    name: 'FlotoCrudContainer',
    emits: ['selection-change', 'pageChange'],
    setup(_, { slots }) {
      return () =>
        h('div', [
          slots['add-controls']?.({ refreshList, create }),
          slots['before-list']?.(),
          slots['bulk-actions']?.({ selectedIds: [1] }),
          slots.disabled?.({ item: items.active }),
          slots.actions?.({ item: items.active, remove, edit }),
          slots.actions?.({ item: items.archived, remove, edit }),
        ])
    },
  }
  const Alert = {
    name: 'MAlert',
    render() {
      return h('div', [this.$slots.default?.(), this.$slots['close-btn']?.()])
    },
  }
  const Tooltip = {
    name: 'MTooltip',
    render() {
      return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
    },
  }
  const mountIt = (props = {}) =>
    mount(CredentialProfileList, {
      props: { allowBulkAction: true, credentialType: 'agent', ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: Container,
          MAlert: Alert,
          MTooltip: Tooltip,
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            emits: ['update:modelValue'],
            render() {
              return h('div', this.$slots.trigger?.())
            },
          },
          BulkUpdateErrorDrawer: { name: 'BulkUpdateErrorDrawer', template: '<div><slot /></div>' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('forwards selection-change from the container', () => {
    const wrapper = mountIt()
    wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('selection-change', [1, 2])
    expect(wrapper.emitted('selection-change')[0]).toEqual([[1, 2]])
  })

  it('search input v-model updates searchTerm and enterKey refreshes', async () => {
    const wrapper = mountIt()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'zz')
    input.vm.$emit('enterKey')
    expect(wrapper.vm.searchTerm).toBe('zz')
    expect(refreshList).toHaveBeenCalled()
  })

  it('filter picker change updates filterType and refreshes list', async () => {
    const wrapper = mountIt()
    wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'archived')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.filterType).toBe('archived')
    expect(refreshList).toHaveBeenCalled()
    expect(wrapper.find('#all-btn').text()).toContain('archived')
  })

  it('space keydown on the filter button triggers click on buttonRef', () => {
    const wrapper = mountIt()
    const click = vi.fn()
    wrapper.vm.buttonRef = { click }
    wrapper
      .findComponent('#all-btn')
      .vm.$emit('keydown', new KeyboardEvent('keydown', { key: ' ' }))
    expect(click).toHaveBeenCalled()
  })

  it('refresh and add buttons call scope handlers; secure banner text reflects enforcement', () => {
    const wrapper = mountIt({ isOptedAgentServerSecureCommunication: true })
    wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('id') === 'refresh-btn')
      .vm.$emit('click')
    expect(refreshList).toHaveBeenCalled()
    const add = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.text() === 'add_credential_profile')
    add.vm.$emit('click')
    expect(create).toHaveBeenCalled()
    expect(wrapper.text()).toContain('enforced')
  })

  it('shows optional when secure communication is not enforced', () => {
    const wrapper = mountIt({ isOptedAgentServerSecureCommunication: false })
    expect(wrapper.text()).toContain('optional')
  })

  it('bulk update errors show alert, and close icon clears them', async () => {
    const wrapper = mountIt()
    wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('bulk_update_error')
    const icons = wrapper.findComponent({ name: 'MAlert' }).findAllComponents({ name: 'MIcon' })
    icons[icons.length - 1].vm.$emit('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('pageChange clears bulk update errors', async () => {
    const wrapper = mountIt()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('switch change toggles profile with inverted value', async () => {
    const wrapper = mountIt()
    wrapper.vm.list = { refresh: vi.fn() }
    wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    await flushPromises()
    expect(apiMocks.toggleEnableCredentialProfileApi).toHaveBeenCalledWith(1, { disabled: true })
  })

  it('action buttons: copy, mouseleave reset, edit, restore', async () => {
    const wrapper = mountIt()
    wrapper.vm.list = { refresh: vi.fn() }
    const byLabel = (l) =>
      wrapper.findAllComponents({ name: 'MButton' }).filter((b) => b.attributes('aria-label') === l)
    const copy = byLabel('copy')[0]
    copy.vm.$emit('click')
    expect(apiMocks.copyToClipboard).toHaveBeenCalledWith('tok')
    expect(wrapper.vm.copyBaseAuthorization).toBe(true)
    copy.vm.$emit('mouseleave')
    expect(wrapper.vm.copyBaseAuthorization).toBe(false)
    byLabel('edit')[0].vm.$emit('click')
    expect(edit).toHaveBeenCalled()
    byLabel('restore')[0].vm.$emit('click')
    await flushPromises()
    expect(apiMocks.restoreCredentialProfileApi).toHaveBeenCalledWith([2])
  })

  it('delete confirm calls remove', () => {
    const wrapper = mountIt()
    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
  })
})
