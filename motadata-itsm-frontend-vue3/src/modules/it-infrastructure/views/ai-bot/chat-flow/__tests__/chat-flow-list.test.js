/**
 * Test type: Component + Integration
 * Covers: ChatFlowList — all API delegates, filter logic, keyboard handler,
 *         searchTerm/filterType reactive state, tableColumns, filterOptions
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))
vi.mock('../chat-flow-form.vue', () => ({
  default: { name: 'ChatFlowForm', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/components/manage-variable-drawer.vue', () => ({
  default: { name: 'ManageVariableDrawer', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/components/settings-drawer.vue', () => ({
  default: { name: 'SettingsDrawer', template: '<div />' },
}))
vi.mock('@/utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))

const mockGetChatFlowApi = vi.fn()
const mockCreateChatFlowApi = vi.fn()
const mockUpdateChatFlowApi = vi.fn()
const mockDeleteChatFlowApi = vi.fn()
const mockGetTrainModelApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getChatFlowApi: (...args) => mockGetChatFlowApi(...args),
  createChatFlowApi: (...args) => mockCreateChatFlowApi(...args),
  updateChatFlowApi: (...args) => mockUpdateChatFlowApi(...args),
  deleteChatFlowApi: (...args) => mockDeleteChatFlowApi(...args),
  getTrainModelApi: (...args) => mockGetTrainModelApi(...args),
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { slotStubs } from '../../../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import ChatFlowList from '../chat-flow-list.vue'

describe('ChatFlowList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetChatFlowApi.mockResolvedValue({ items: [], total: 0 })
    mockCreateChatFlowApi.mockResolvedValue({ id: 1, name: 'New Flow' })
    mockUpdateChatFlowApi.mockResolvedValue({ id: 1, name: 'Updated Flow' })
    mockDeleteChatFlowApi.mockResolvedValue({})
    mockGetTrainModelApi.mockResolvedValue({})
  })

  // ── Rendering ──────────────────────────────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ChatFlowList', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.vm.$options.name).toBe('ChatFlowList')
  })

  it('renders HTML output', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.html()).toBeTruthy()
  })

  // ── Reactive state defaults ────────────────────────────────────────────────

  it('searchTerm initializes to empty string', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
  })

  it('filterType initializes to undefined', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.vm.$.setupState.filterType).toBeUndefined()
  })

  it('buttonRef initializes to null', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.vm.$.setupState.buttonRef).toBeNull()
  })

  // ── getChatFlow ────────────────────────────────────────────────────────────

  it('getChatFlow passes empty filter when searchTerm and filterType are unset', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.getChatFlow(10, 0)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('getChatFlow includes name in filter when searchTerm is set', async () => {
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.searchTerm = 'my flow'
    await wrapper.vm.$.setupState.getChatFlow(20, 5)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith({ name: 'my flow' }, 20, 5)
  })

  it('getChatFlow maps virtual_agent filterType to "web"', async () => {
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.filterType = 'virtual_agent'
    await wrapper.vm.$.setupState.getChatFlow(10, 0)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith(
      expect.objectContaining({ filterType: 'web' }),
      10,
      0
    )
  })

  it('getChatFlow passes non-virtual_agent filterType as-is (slack)', async () => {
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.filterType = 'slack'
    await wrapper.vm.$.setupState.getChatFlow(10, 0)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith(
      expect.objectContaining({ filterType: 'slack' }),
      10,
      0
    )
  })

  it('getChatFlow passes non-virtual_agent filterType as-is (teams)', async () => {
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.filterType = 'teams'
    await wrapper.vm.$.setupState.getChatFlow(10, 0)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith(
      expect.objectContaining({ filterType: 'teams' }),
      10,
      0
    )
  })

  it('getChatFlow passes non-virtual_agent filterType as-is (telegram)', async () => {
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.filterType = 'telegram'
    await wrapper.vm.$.setupState.getChatFlow(5, 10)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith(
      expect.objectContaining({ filterType: 'telegram' }),
      5,
      10
    )
  })

  it('getChatFlow includes both name and filterType when both are set', async () => {
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.searchTerm = 'greet'
    wrapper.vm.$.setupState.filterType = 'whatsapp'
    await wrapper.vm.$.setupState.getChatFlow(10, 0)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith(
      { name: 'greet', filterType: 'whatsapp' },
      10,
      0
    )
  })

  it('getChatFlow returns the result from getChatFlowApi', async () => {
    const apiResult = { items: [{ id: 1, name: 'Flow A' }], total: 1 }
    mockGetChatFlowApi.mockResolvedValue(apiResult)
    const wrapper = shallowMount(ChatFlowList)
    const result = await wrapper.vm.$.setupState.getChatFlow(10, 0)
    expect(result).toEqual(apiResult)
  })

  it('getChatFlow passes correct limit and offset to API', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.getChatFlow(50, 100)
    expect(mockGetChatFlowApi).toHaveBeenCalledWith({}, 50, 100)
  })

  // ── addChatFlow ────────────────────────────────────────────────────────────

  it('addChatFlow delegates to createChatFlowApi with data', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.addChatFlow({ name: 'New Flow', enabled: true })
    expect(mockCreateChatFlowApi).toHaveBeenCalledWith({ name: 'New Flow', enabled: true })
  })

  it('addChatFlow returns the API result', async () => {
    const created = { id: 42, name: 'Created Flow' }
    mockCreateChatFlowApi.mockResolvedValue(created)
    const wrapper = shallowMount(ChatFlowList)
    const result = await wrapper.vm.$.setupState.addChatFlow({ name: 'Created Flow' })
    expect(result).toEqual(created)
  })

  it('addChatFlow is called only once per invocation', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.addChatFlow({ name: 'Once' })
    expect(mockCreateChatFlowApi).toHaveBeenCalledTimes(1)
  })

  // ── updateChatFlow ─────────────────────────────────────────────────────────

  it('updateChatFlow delegates to updateChatFlowApi with data', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.updateChatFlow({ id: 7, name: 'Updated', enabled: false })
    expect(mockUpdateChatFlowApi).toHaveBeenCalledWith({ id: 7, name: 'Updated', enabled: false })
  })

  it('updateChatFlow returns the API result', async () => {
    const updated = { id: 7, name: 'Updated Flow' }
    mockUpdateChatFlowApi.mockResolvedValue(updated)
    const wrapper = shallowMount(ChatFlowList)
    const result = await wrapper.vm.$.setupState.updateChatFlow({ id: 7 })
    expect(result).toEqual(updated)
  })

  // ── deleteChatFlow ─────────────────────────────────────────────────────────

  it('deleteChatFlow calls deleteChatFlowApi with the item id', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.deleteChatFlow({ id: 5 })
    expect(mockDeleteChatFlowApi).toHaveBeenCalledWith(5)
  })

  it('deleteChatFlow calls deleteChatFlowApi with id=1', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.deleteChatFlow({ id: 1 })
    expect(mockDeleteChatFlowApi).toHaveBeenCalledWith(1)
  })

  it('deleteChatFlow is called only once per invocation', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.deleteChatFlow({ id: 99 })
    expect(mockDeleteChatFlowApi).toHaveBeenCalledTimes(1)
  })

  // ── trainModel ─────────────────────────────────────────────────────────────

  it('trainModel delegates to getTrainModelApi', async () => {
    const wrapper = shallowMount(ChatFlowList)
    await wrapper.vm.$.setupState.trainModel()
    expect(mockGetTrainModelApi).toHaveBeenCalledTimes(1)
  })

  it('trainModel returns the API result', async () => {
    mockGetTrainModelApi.mockResolvedValue({ status: 'ok' })
    const wrapper = shallowMount(ChatFlowList)
    const result = await wrapper.vm.$.setupState.trainModel()
    expect(result).toEqual({ status: 'ok' })
  })

  // ── handleFilterChange ─────────────────────────────────────────────────────

  it('handleFilterChange sets filterType to undefined when key is "all"', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.filterType = 'slack'
    wrapper.vm.$.setupState.handleFilterChange('all', refreshList)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.filterType).toBeUndefined()
  })

  it('handleFilterChange sets filterType to the given key when not "all"', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.handleFilterChange('telegram', refreshList)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.filterType).toBe('telegram')
  })

  it('handleFilterChange calls refreshList', () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.handleFilterChange('slack', refreshList)
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('handleFilterChange calls refreshList even when key is "all"', () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.handleFilterChange('all', refreshList)
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('handleFilterChange sets filterType to "facebook_messenger" correctly', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.handleFilterChange('facebook_messenger', refreshList)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.filterType).toBe('facebook_messenger')
  })

  it('handleFilterChange sets filterType to "virtual_agent" correctly', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.handleFilterChange('virtual_agent', refreshList)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.filterType).toBe('virtual_agent')
  })

  // ── handleKeyDown ──────────────────────────────────────────────────────────

  it('handleKeyDown does nothing for non-KeyboardEvent', () => {
    const wrapper = shallowMount(ChatFlowList)
    // Should not throw
    expect(() => wrapper.vm.$.setupState.handleKeyDown({})).not.toThrow()
  })

  it('handleKeyDown calls preventDefault and button.click on Space key', () => {
    const wrapper = shallowMount(ChatFlowList)
    const mockClick = vi.fn()
    wrapper.vm.$.setupState.buttonRef = { click: mockClick }
    const event = new KeyboardEvent('keydown', { key: ' ' })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(preventDefaultSpy).toHaveBeenCalled()
    expect(mockClick).toHaveBeenCalledTimes(1)
  })

  it('handleKeyDown does not call click for non-Space keys', () => {
    const wrapper = shallowMount(ChatFlowList)
    const mockClick = vi.fn()
    wrapper.vm.$.setupState.buttonRef = { click: mockClick }
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(mockClick).not.toHaveBeenCalled()
  })

  it('handleKeyDown does not throw when buttonRef is null and Space pressed', () => {
    const wrapper = shallowMount(ChatFlowList)
    wrapper.vm.$.setupState.buttonRef = null
    const event = new KeyboardEvent('keydown', { key: ' ' })
    expect(() => wrapper.vm.$.setupState.handleKeyDown(event)).not.toThrow()
  })

  // ── tableColumns ───────────────────────────────────────────────────────────

  it('tableColumns has 4 columns', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.vm.$.setupState.tableColumns).toHaveLength(4)
  })

  it('tableColumns keys are name, description, enabled, actions', () => {
    const wrapper = shallowMount(ChatFlowList)
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'enabled', 'actions'])
  })

  it('tableColumns name column has width 150px', () => {
    const wrapper = shallowMount(ChatFlowList)
    const nameCol = wrapper.vm.$.setupState.tableColumns.find((c) => c.key === 'name')
    expect(nameCol.width).toBe('150px')
    expect(nameCol.minWidth).toBe('150px')
  })

  // ── filterOptions ──────────────────────────────────────────────────────────

  it('filterOptions has 10 entries', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.vm.$.setupState.filterOptions).toHaveLength(10)
  })

  it('filterOptions first entry key is "all"', () => {
    const wrapper = shallowMount(ChatFlowList)
    expect(wrapper.vm.$.setupState.filterOptions[0].key).toBe('all')
  })

  it('filterOptions includes virtual_agent, slack, teams, telegram, facebook_messenger, whatsapp, viber, line, google_chat keys', () => {
    const wrapper = shallowMount(ChatFlowList)
    const keys = wrapper.vm.$.setupState.filterOptions.map((o) => o.key)
    expect(keys).toEqual(
      expect.arrayContaining([
        'all',
        'virtual_agent',
        'slack',
        'teams',
        'telegram',
        'facebook_messenger',
        'whatsapp',
        'viber',
        'line',
        'google_chat',
      ])
    )
  })

  // ── Isolated API invocations (independent mounts) ──────────────────────────

  it('getChatFlowApi is not called during mount alone', () => {
    shallowMount(ChatFlowList)
    // FlotoCrudContainer is stubbed; fetch-fn is not auto-invoked
    expect(mockGetChatFlowApi).not.toHaveBeenCalled()
  })

  it('createChatFlowApi is not called during mount alone', () => {
    shallowMount(ChatFlowList)
    expect(mockCreateChatFlowApi).not.toHaveBeenCalled()
  })

  it('deleteChatFlowApi is not called during mount alone', () => {
    shallowMount(ChatFlowList)
    expect(mockDeleteChatFlowApi).not.toHaveBeenCalled()
  })

  describe('rendered crud slots', () => {
    const fns = {
      create: vi.fn(),
      refreshList: vi.fn(),
      remove: vi.fn(),
      edit: vi.fn(),
      update: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
    }
    const mountWith = (item) =>
      fullMount(ChatFlowList, {
        global: {
          stubs: {
            ...slotStubs(
              [
                'MRow',
                'MCol',
                'MInput',
                'MIcon',
                'MButton',
                'MTooltip',
                'MSwitch',
                'FlotoLink',
                'FlotoDeleteBtn',
                'FlotoDropdownPicker',
                'ChatFlowForm',
                'SettingsDrawer',
                'ManageVariableDrawer',
              ],
              {}
            ),
            FlotoCrudContainer: slotStubs(['FlotoCrudContainer'], {
              FlotoCrudContainer: {
                ...fns,
                items: [],
                item,
                processing: false,
                resetForm: vi.fn(),
              },
            }).FlotoCrudContainer,
          },
        },
      })

    beforeEach(() => Object.values(fns).forEach((f) => f.mockClear()))

    it('wires toolbar controls: create, train model, search and filter', async () => {
      const wrapper = mountWith({
        id: 3,
        name: 'F',
        canEdit: true,
        canDelete: true,
        enabled: false,
      })
      await wrapper.find('#create-chat-flow-btn').trigger('click')
      expect(fns.create).toHaveBeenCalled()
      await wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'train-model-btn')
        .vm.$emit('click')
      expect(mockGetTrainModelApi).toHaveBeenCalled()
      const input = wrapper.findComponent({ name: 'MInput' })
      await input.vm.$emit('update:modelValue', 'abc')
      expect(wrapper.vm.$.setupState.searchTerm).toBe('abc')
      expect(fns.refreshList).toHaveBeenCalled()
      await wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'slack')
      expect(wrapper.vm.$.setupState.filterType).toBe('slack')
      expect(wrapper.find('#all-btn').text()).toContain('slack')
    })

    it('renders row cells for an editable item and fires row actions', async () => {
      const wrapper = mountWith({
        id: 3,
        name: 'Flow X',
        description: 'D',
        canEdit: true,
        canDelete: true,
        enabled: false,
      })
      expect(wrapper.findComponent({ name: 'FlotoLink' }).text()).toContain('Flow X')
      expect(wrapper.text()).toContain('edit_module')
      await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
      expect(fns.update).toHaveBeenCalledWith(expect.objectContaining({ id: 3, enabled: true }))
      await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(fns.remove).toHaveBeenCalled()
      await wrapper.find('#update-save-btn').trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      await wrapper.find('#cancel-btn').trigger('click')
      expect(fns.cancel).toHaveBeenCalled()
    })

    it('renders plain name and hides delete for a read-only new item', () => {
      const wrapper = mountWith({ name: 'Plain', canEdit: false, canDelete: false })
      expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
      expect(wrapper.text()).toContain('Plain')
      expect(wrapper.text()).toContain('create_module')
    })
  })
})
