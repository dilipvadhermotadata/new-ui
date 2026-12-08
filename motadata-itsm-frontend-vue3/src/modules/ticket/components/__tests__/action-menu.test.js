import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/components/approval/approval-action.vue', () => ({
  default: { name: 'ApprovalAction', template: '<div />' },
}))
vi.mock('../action-menu-items/request-signature-preview.vue', () => ({
  default: { name: 'RequestSignaturePreview', template: '<div />' },
}))
vi.mock('../action-menu-items/mark-as-spam.vue', () => ({
  default: { name: 'MarkAsSpam', template: '<div />' },
}))
vi.mock('../action-menu-items/add-watcher.vue', () => ({
  default: { name: 'AddWatcher', template: '<div />' },
}))
vi.mock('../action-menu-items/watch.vue', () => ({
  default: { name: 'Watch', template: '<div />' },
}))
vi.mock('../action-menu-items/send-feedback.vue', () => ({
  default: { name: 'SendFeedback', template: '<div />' },
}))
vi.mock('../action-menu-items/scenario.vue', () => ({
  default: { name: 'Scenario', template: '<div />' },
}))
vi.mock('../action-menu-items/print.vue', () => ({
  default: { name: 'Print', template: '<div />' },
}))
vi.mock('../action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div />' },
}))
vi.mock('../action-menu-items/split-request-action.vue', () => ({
  default: { name: 'SplitRequestAction', template: '<div />' },
}))
vi.mock('@components/transition/transition-drawer.vue', () => ({
  default: { name: 'TransitionDrawer', template: '<div />' },
}))
vi.mock('../action-menu-items/conversion/conversion.vue', () => ({
  default: { name: 'ConversionDrawer', template: '<div />' },
}))

vi.mock('../../ticket-api', () => ({
  updateWatcherApi: vi.fn(() => Promise.resolve({ technicians: [1, 2] })),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    SERVICE_CATALOG: 'service_catalog',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'service_catalog'] },
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: {
      value: ['request.create.approval', 'request.digital_signature.request'],
    },
  }),
}))

import ActionMenu from '../action-menu.vue'

describe('ActionMenu', () => {
  let wrapper

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const factory = (props = {}) =>
    shallowMount(ActionMenu, {
      props: {
        moduleName: 'request',
        ticket: { id: 1, name: 'REQ-1', subject: 'subj', spam: false },
        updateWatcher: vi.fn(),
        watcherData: { technicians: [] },
        ...props,
      },
    })

  it('mounts without errors', () => {
    wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('default disabled is false', () => {
    wrapper = factory()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('hasRequestModule is true when in availableModules', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.hasRequestModule).toBe(true)
  })

  it('hasServiceCatalogModule is true when present', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.hasServiceCatalogModule).toBe(true)
  })

  it('hasCreateApprovalPermission is true for request', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.hasCreateApprovalPermission).toBe(true)
  })

  it('canRequestSignature is true for request', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.canRequestSignature).toBe(true)
  })

  it('canRequestSignature is false for spam ticket', () => {
    wrapper = factory({ ticket: { id: 1, name: 'REQ-1', subject: 's', spam: true } })
    expect(wrapper.vm.$.setupState.canRequestSignature).toBe(false)
  })

  it('canRequestSignature becomes true again once spam is cleared', async () => {
    wrapper = factory({ ticket: { id: 1, name: 'REQ-1', subject: 's', spam: true } })
    await wrapper.setProps({ ticket: { id: 1, name: 'REQ-1', subject: 's', spam: false } })
    expect(wrapper.vm.$.setupState.canRequestSignature).toBe(true)
  })

  it('isUserWatching is false when user not in technicians', () => {
    wrapper = factory({ watcherData: { technicians: [2, 3] } })
    expect(wrapper.vm.$.setupState.isUserWatching).toBe(false)
  })

  it('isUserWatching is true when user is in technicians', () => {
    wrapper = factory({ watcherData: { technicians: [1] } })
    expect(wrapper.vm.$.setupState.isUserWatching).toBe(true)
  })

  it('requestSignatureModuleName uses SERVICE_CATALOG when serviceCatalogId present', () => {
    wrapper = factory({
      ticket: { id: 1, name: 'REQ-1', subject: 's', spam: false, serviceCatalogId: 99 },
    })
    expect(wrapper.vm.$.setupState.requestSignatureModuleName).toBe('service_catalog')
  })

  it('requestSignatureModuleName falls back to moduleName when no serviceCatalogId', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.requestSignatureModuleName).toBe('request')
  })

  it('allowAskForApproval is true for non-spam, non-disabled', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.allowAskForApproval).toBe(true)
  })

  it('allowAskForApproval is true for spam ticket', () => {
    wrapper = factory({ ticket: { id: 1, name: 'REQ-1', subject: 's', spam: true } })
    expect(wrapper.vm.$.setupState.allowAskForApproval).toBe(true)
  })

  it('allowAskForApproval is false for a disabled spam ticket', () => {
    wrapper = factory({
      ticket: { id: 1, name: 'REQ-1', subject: 's', spam: true },
      disabled: true,
    })
    expect(wrapper.vm.$.setupState.allowAskForApproval).toBe(false)
  })

  it('allowAskForApproval for change module depends on changeStage=approval', () => {
    wrapper = factory({
      moduleName: 'change',
      changeStage: 'approval',
      ticket: { id: 1, name: 'C-1', spam: false },
    })
    expect(wrapper.vm.$.setupState.allowAskForApproval).toBe(true)
  })

  it('hide sets dropdownOpen to false', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.dropdownOpen = true
    wrapper.vm.$.setupState.hide()
    expect(wrapper.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('openScenarioDrawer sets showScenarioDrawer to true', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openScenarioDrawer()
    expect(wrapper.vm.$.setupState.showScenarioDrawer).toBe(true)
  })

  it('openStatusTransitionDrawer sets showStatusTransitionDrawer', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openStatusTransitionDrawer()
    expect(wrapper.vm.$.setupState.showStatusTransitionDrawer).toBe(true)
  })

  it('openAssignmentTransitionDrawer sets show flag', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openAssignmentTransitionDrawer()
    expect(wrapper.vm.$.setupState.showAssignmentTransitionDrawer).toBe(true)
  })

  it('openAddWatcherDrawer sets show flag', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openAddWatcherDrawer()
    expect(wrapper.vm.$.setupState.showAddWatcherDrawer).toBe(true)
  })

  it('openSplitRequestDrawer sets show flag', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openSplitRequestDrawer()
    expect(wrapper.vm.$.setupState.showSplitRequestDrawer).toBe(true)
  })

  it('openConversionDrawer sets show flag', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openConversionDrawer()
    expect(wrapper.vm.$.setupState.showConversionDrawer).toBe(true)
  })

  it('openChangeServiceDrawer sets show flag', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openChangeServiceDrawer()
    expect(wrapper.vm.$.setupState.showChangeServiceDrawer).toBe(true)
  })

  it('openApprovalDrawer sets show flag', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openApprovalDrawer()
    expect(wrapper.vm.$.setupState.showApprovalDrawer).toBe(true)
  })

  it('openRequestSignatureDrawer sets show flag', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.openRequestSignatureDrawer()
    expect(wrapper.vm.$.setupState.showRequestSignatureDrawer).toBe(true)
  })

  it('handleArchive emits archive event', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleArchive()
    expect(wrapper.emitted('archive')).toBeTruthy()
  })

  it('handleSpamRequest emits update event with spam=true', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleSpamRequest()
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('update')[0][0]).toEqual({ spam: true })
  })

  it('handleApprovalDone closes the drawer and emits approval-changed', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.showApprovalDrawer = true
    wrapper.vm.$.setupState.handleApprovalDone()
    expect(wrapper.vm.$.setupState.showApprovalDrawer).toBe(false)
    expect(wrapper.emitted('approval-changed')).toBeTruthy()
  })

  it('handleMenuClick hides menu and calls fn', () => {
    wrapper = factory()
    const fn = vi.fn()
    wrapper.vm.$.setupState.dropdownOpen = true
    wrapper.vm.$.setupState.handleMenuClick(fn)
    expect(fn).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('handleMenuClick with no fn does not throw', () => {
    wrapper = factory()
    expect(() => wrapper.vm.$.setupState.handleMenuClick()).not.toThrow()
  })

  it('handleDropdownVisibleChange sets dropdownOpen', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleDropdownVisibleChange(true)
    expect(wrapper.vm.$.setupState.dropdownOpen).toBe(true)
  })

  it('handleActionMenuShow calls actionMenuWrapper updateMenuItems', () => {
    wrapper = factory()
    const updateMenuItems = vi.fn()
    wrapper.vm.$.setupState.actionMenuWrapper = { updateMenuItems }
    wrapper.vm.$.setupState.menuContainerRef = {}
    wrapper.vm.$.setupState.handleActionMenuShow()
    expect(updateMenuItems).toHaveBeenCalled()
  })

  it('handleUpdateWatcher calls updateWatcherApi and emits watch-changed', async () => {
    wrapper = factory()
    const result = await wrapper.vm.$.setupState.handleUpdateWatcher({
      technicians: [1],
    })
    expect(result.technicians).toEqual([1, 2])
    expect(wrapper.emitted('watch-changed')).toBeTruthy()
  })

  it('handleWatch invokes update with current user added', async () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleWatch()
    await new Promise((r) => setTimeout(r, 5))
    expect(wrapper.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('handleUnwatch invokes update with current user removed', async () => {
    wrapper = factory({ watcherData: { technicians: [1] } })
    wrapper.vm.$.setupState.handleUnwatch()
    await new Promise((r) => setTimeout(r, 5))
    expect(wrapper.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('handleWatcherSaved syncs local watcher so a later watch keeps added watchers', async () => {
    const { updateWatcherApi } = await import('../../ticket-api')
    wrapper = factory({ watcherData: { technicians: [] } })

    // Emit through the child so the `@saved` template binding itself is covered —
    // the original bug was that binding pointing at a deleted function.
    await wrapper.findComponent({ name: 'AddWatcher' }).vm.$emit('saved', {
      technicians: [7],
      technicianGroups: [3],
    })

    updateWatcherApi.mockClear()
    wrapper.vm.$.setupState.handleWatch()
    await new Promise((r) => setTimeout(r, 5))

    expect(updateWatcherApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ technicians: [7, 1], technicianGroups: [3] })
    )
  })
})

describe('ActionMenu rendered #menu slot', () => {
  const wrappers = []
  const mountMenu = (props = {}) => {
    const w = mount(ActionMenu, {
      props: {
        moduleName: 'request',
        ticket: { id: 1, name: 'REQ-1', subject: 'subj', spam: false },
        updateWatcher: vi.fn(),
        watcherData: { technicians: [] },
        ...props,
      },
      global: { stubs: { MDropdown: slotStub('MDropdown') } },
    })
    wrappers.push(w)
    return w
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
  })

  it.each([
    ['ask-for-approval', {}, true],
    ['ask-for-approval', { disabled: true }, false],
    ['ask-for-approval', { ticket: { id: 1, name: 'R', spam: true } }, true],
    ['request-signature', {}, true],
    ['request-signature', { disabled: true }, false],
    ['request-signature', { ticket: { id: 1, name: 'R', spam: true } }, false],
    ['split-request', {}, true],
    ['split-request', { disabled: true }, false],
    ['mark-as-spam', {}, true],
    ['mark-as-spam', { ticket: { id: 1, name: 'R', spam: true } }, false],
    ['add-watcher', {}, true],
    ['add-watcher', { disabled: true }, false],
    ['watch', {}, true],
    ['watch', { disabled: true }, false],
    ['scenario', {}, true],
    ['scenario', { disabled: true }, false],
    ['status-transition', {}, true],
    ['assignment-transition', {}, true],
    ['converion-action', {}, true],
    ['converion-action', { isTicketClosed: true }, false],
    ['converion-action', { isTicketResolve: true }, false],
    ['change-service-action', {}, false],
    [
      'change-service-action',
      { ticket: { id: 1, name: 'R', spam: false, serviceCatalogId: 5 } },
      true,
    ],
    [
      'change-service-action',
      { ticket: { id: 1, name: 'R', spam: false, serviceCatalogId: 5 }, isTicketClosed: true },
      false,
    ],
    ['archive', { disabled: true }, true],
    ['print', { disabled: true }, true],
    ['ask-for-feedback', {}, true],
  ])('item #%s with %j present=%s', (id, props, present) => {
    const w = mountMenu(props)
    expect(w.find(`#${id}`).exists()).toBe(present)
  })

  it('non-request modules only show approval for change at approval stage', () => {
    const w = mountMenu({
      moduleName: 'change',
      changeStage: 'approval',
      ticket: { id: 1, name: 'C-1', spam: false },
    })
    expect(w.find('#ask-for-approval').exists()).toBe(false)
    expect(w.find('#status-transition').exists()).toBe(false)
    expect(w.find('#scenario').exists()).toBe(false)
    expect(w.find('#archive').exists()).toBe(true)
  })

  it('shows group headings and separators only for populated groups', () => {
    const full = mountMenu()
    expect(full.findAll('.action-menu-group').length).toBe(4)
    expect(full.findAll('.action-menu-separator').length).toBe(3)

    const trimmed = mountMenu({
      moduleName: 'change',
      changeStage: 'draft',
      ticket: { id: 1, name: 'C-1', spam: false },
    })
    expect(trimmed.findAll('.action-menu-group').length).toBe(1)
    expect(trimmed.findAll('.action-menu-separator').length).toBe(0)
  })

  it('shows the incident label for catalog tickets and service request otherwise', () => {
    const plain = mountMenu()
    expect(plain.find('#converion-action').text()).toContain('service_request')
    const catalog = mountMenu({
      ticket: { id: 1, name: 'R', spam: false, serviceCatalogId: 5 },
    })
    expect(catalog.find('#converion-action').text()).toContain('incident')
  })

  it.each([
    ['ask-for-approval', 'ApprovalAction', 0],
    ['request-signature', 'RequestSignaturePreview', 0],
    ['split-request', 'SplitRequestAction', 0],
    ['add-watcher', 'AddWatcher', 0],
    ['scenario', 'Scenario', 0],
    ['status-transition', 'TransitionDrawer', 0],
    ['assignment-transition', 'TransitionDrawer', 1],
    ['converion-action', 'ConversionDrawer', 0],
  ])('clicking #%s opens %s', async (id, name, index) => {
    const w = mountMenu({ ticket: { id: 1, name: 'R', spam: false } })
    const drawer = () => w.findAllComponents({ name })[index]
    expect(drawer().attributes('show')).not.toBe('true')
    await w.find(`#${id}`).trigger('click')
    expect(drawer().attributes('show')).toBe('true')
  })

  it('clicking change-service opens the is-change-service drawer', async () => {
    const w = mountMenu({ ticket: { id: 1, name: 'R', spam: false, serviceCatalogId: 5 } })
    await w.find('#change-service-action').trigger('click')
    expect(w.findAllComponents({ name: 'ConversionDrawer' })[1].attributes('show')).toBe('true')
  })

  it('forwards drawer events: refresh, signature-sent, update:show', async () => {
    const w = mountMenu()
    await w.findAllComponents({ name: 'ConversionDrawer' })[0].vm.$emit('refresh')
    await w.findAllComponents({ name: 'ConversionDrawer' })[1].vm.$emit('refresh')
    expect(w.emitted('refresh')).toHaveLength(2)
    await w.findComponent({ name: 'RequestSignaturePreview' }).vm.$emit('signature-sent')
    expect(w.emitted('signature-sent')).toHaveLength(1)
    await w.find('#scenario').trigger('click')
    await w.findComponent({ name: 'Scenario' }).vm.$emit('done')
    expect(w.findComponent({ name: 'Scenario' }).attributes('show')).not.toBe('true')
  })

  it('mark-as-spam item emits update with spam true via its handler prop', async () => {
    const w = mountMenu()
    const spam = w.findComponent({ name: 'MarkAsSpam' })
    await spam.vm.$attrs['handle-spam-requests']?.()
    expect(w.emitted('update')[0]).toEqual([{ spam: true }])
  })

  it('archive done emits archive and print renders', async () => {
    const w = mountMenu()
    await w.findComponent({ name: 'Archive' }).vm.$emit('done')
    expect(w.emitted('archive')).toHaveLength(1)
    expect(w.findComponent({ name: 'Print' }).exists()).toBe(true)
  })

  it('watch event adds the current user and emits watch-changed', async () => {
    const { updateWatcherApi } = await import('../../ticket-api')
    const w = mountMenu({ watcherData: { technicians: [9] } })
    await w.findComponent({ name: 'Watch' }).vm.$emit('watch')
    await flushPromises()
    expect(updateWatcherApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ id: 1, technicians: [9, 1] })
    )
    expect(w.emitted('watch-changed')[0]).toEqual([{ technicians: [1, 2] }])
  })

  it('unwatch event removes only the current user', async () => {
    const { updateWatcherApi } = await import('../../ticket-api')
    const w = mountMenu({ watcherData: { technicians: [9, 1] } })
    await w.findComponent({ name: 'Watch' }).vm.$emit('unwatch')
    await flushPromises()
    expect(updateWatcherApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ technicians: [9] })
    )
    expect(w.emitted('watch-changed')).toHaveLength(1)
  })

  it('watch with no technicians list falls back to an empty list', async () => {
    const { updateWatcherApi } = await import('../../ticket-api')
    const w = mountMenu({ watcherData: null })
    await w.findComponent({ name: 'Watch' }).vm.$emit('watch')
    await flushPromises()
    expect(updateWatcherApi.mock.calls[0][1].technicians).toEqual([1])
    const bare = mountMenu({ watcherData: null })
    await bare.findComponent({ name: 'Watch' }).vm.$emit('unwatch')
    await flushPromises()
    expect(updateWatcherApi.mock.calls[1][1].technicians).toEqual([])
  })

  it('watcherData prop changes resync the local watcher', async () => {
    const { updateWatcherApi } = await import('../../ticket-api')
    const w = mountMenu({ watcherData: { technicians: [] } })
    await w.setProps({ watcherData: { technicians: [4] } })
    await w.findComponent({ name: 'Watch' }).vm.$emit('watch')
    await flushPromises()
    expect(updateWatcherApi.mock.calls[0][1].technicians).toEqual([4, 1])
  })

  it('dropdown open-change opens and menu click closes it', async () => {
    const w = mountMenu()
    await w.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
    expect(w.vm.$.setupState.dropdownOpen).toBe(true)
    await w.find('#split-request').trigger('click')
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('bus handlers: dropdown-open command guards and scenario shortcut', async () => {
    const Bus = (await import('@/utils/emitter')).default
    const w = mountMenu({ watcherData: { technicians: [1] } })
    const handler = (name) => Bus.on.mock.calls.filter((c) => c[0] === name).at(-1)[1]
    const open = handler('dropdown-open')
    open({ command: 'watch' })
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
    open({ command: 'scenario' })
    expect(w.vm.$.setupState.dropdownOpen).toBe(true)
    handler('scenario')()
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
    expect(w.vm.$.setupState.showScenarioDrawer).toBe(true)

    const other = mountMenu({ moduleName: 'change', ticket: { id: 2, name: 'C' } })
    const otherOpen = handler('dropdown-open')
    otherOpen({ command: 'mark-spam' })
    expect(other.vm.$.setupState.dropdownOpen).toBe(false)
    handler('scenario')()
    expect(other.vm.$.setupState.showScenarioDrawer).toBe(false)
    other.unmount()
    wrappers.pop()
    expect(Bus.off).toHaveBeenCalledWith('scenario', expect.any(Function))
  })
})
