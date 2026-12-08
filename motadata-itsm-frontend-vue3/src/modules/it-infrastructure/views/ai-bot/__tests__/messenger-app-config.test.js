import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/messenger-app-config-form.vue', () => ({
  default: { name: 'MessengerAppConfigForm', template: '<div />' },
}))
vi.mock(
  '@/modules/it-infrastructure/views/ai-bot/messenger-app-config-settings-drawer.vue',
  () => ({ default: { name: 'MessengerAppConfigSettingsDrawer', template: '<div />' } })
)

const mockGetMessengerAppConfigApi = vi.fn()
const mockCreateMessengerAppConfigApi = vi.fn()
const mockUpdateMessengerAppConfigApi = vi.fn()
const mockDeleteMessengerAppConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getMessengerAppConfigApi: (...args) => mockGetMessengerAppConfigApi(...args),
  createMessengerAppConfigApi: (...args) => mockCreateMessengerAppConfigApi(...args),
  updateMessengerAppConfigApi: (...args) => mockUpdateMessengerAppConfigApi(...args),
  deleteMessengerAppConfigApi: (...args) => mockDeleteMessengerAppConfigApi(...args),
}))

const mockGetMessengerFromTicketApi = vi.fn()
const mockUpdateMessengerFromTicketApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/messenger-from-ticket-api.js', () => ({
  getMessengerFromTicketApi: (...args) => mockGetMessengerFromTicketApi(...args),
  updateMessengerFromTicketApi: (...args) => mockUpdateMessengerFromTicketApi(...args),
}))

import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import MessengerAppConfig from '../messenger-app-config.vue'

describe('MessengerAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetMessengerAppConfigApi.mockResolvedValue({ items: [], total: 0 })
    mockCreateMessengerAppConfigApi.mockResolvedValue({ id: 1 })
    mockUpdateMessengerAppConfigApi.mockResolvedValue({ id: 1, enabled: true })
    mockDeleteMessengerAppConfigApi.mockResolvedValue({})
    mockGetMessengerFromTicketApi.mockResolvedValue({ enabled: false, clientId: '' })
    mockUpdateMessengerFromTicketApi.mockResolvedValue({ enabled: true, clientId: 'x' })
  })

  it('renders without errors (aiBot mode)', () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name MessengerAppConfig', () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    expect(wrapper.vm.$options.name).toBe('MessengerAppConfig')
  })

  it('does NOT call getMessengerFromTicketApi when componentKey is aiBot', () => {
    shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    expect(mockGetMessengerFromTicketApi).not.toHaveBeenCalled()
  })

  it('calls getMessengerFromTicketApi when componentKey is not aiBot', async () => {
    shallowMount(MessengerAppConfig, { props: { componentKey: 'messagingApp' } })
    await flushPromises()
    expect(mockGetMessengerFromTicketApi).toHaveBeenCalledTimes(1)
  })

  it('getMessengerAppConfig delegates to getMessengerAppConfigApi', async () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    await wrapper.vm.$.setupState.getMessengerAppConfig(10, 0)
    expect(mockGetMessengerAppConfigApi).toHaveBeenCalledWith(10, 0)
  })

  it('createMessengerAppConfig delegates to createMessengerAppConfigApi', async () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    await wrapper.vm.$.setupState.createMessengerAppConfig({ name: 'Test' })
    expect(mockCreateMessengerAppConfigApi).toHaveBeenCalledWith({ name: 'Test' })
  })

  it('updateMessengerAppConfig delegates to updateMessengerAppConfigApi', async () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    await wrapper.vm.$.setupState.updateMessengerAppConfig({ id: 1, name: 'Updated' })
    expect(mockUpdateMessengerAppConfigApi).toHaveBeenCalledWith({ id: 1, name: 'Updated' })
  })

  it('deleteMessengerAppConfig delegates to deleteMessengerAppConfigApi with id', async () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    await wrapper.vm.$.setupState.deleteMessengerAppConfig({ id: 5 })
    expect(mockDeleteMessengerAppConfigApi).toHaveBeenCalledWith(5)
  })

  it('handleSubmit calls updateMessengerFromTicketApi when componentKey is not aiBot', async () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'messagingApp' } })
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateMessengerFromTicketApi).toHaveBeenCalledWith(wrapper.vm.$.setupState.formData)
  })

  it('handleSubmit does not call updateMessengerFromTicketApi when componentKey is aiBot', async () => {
    const wrapper = shallowMount(MessengerAppConfig, { props: { componentKey: 'aiBot' } })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateMessengerFromTicketApi).not.toHaveBeenCalled()
  })

  describe('rendered slots', () => {
    const fns = {
      create: vi.fn(),
      remove: vi.fn(),
      edit: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
    }
    const common = [
      'MRow',
      'MCol',
      'MButton',
      'MTooltip',
      'MIcon',
      'MSwitch',
      'MDivider',
      'FlotoDeleteBtn',
      'FlotoContentLoader',
      'FlotoFormItem',
      'FlotoLink',
      'MessengerAppConfigForm',
      'MessengerAppConfigSettingsDrawer',
    ]
    const mountWith = async (componentKey, item = {}, extra = {}) => {
      const wrapper = fullMount(MessengerAppConfig, {
        props: { componentKey },
        global: {
          stubs: {
            ...slotStubs(common),
            FlotoCrudContainer: scopedStub('FlotoCrudContainer', {
              ...fns,
              item,
              processing: false,
            }),
            FlotoForm: slotStubs(['FlotoForm']).FlotoForm,
            ...extra,
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    beforeEach(() => Object.values(fns).forEach((f) => f.mockClear()))

    it('renders the aiBot table slots and wires row actions', async () => {
      const wrapper = await mountWith('aiBot', { id: 4, name: '', enabled: true })
      expect(wrapper.text()).toContain('edit_module')
      expect(wrapper.text()).toContain('---')
      expect(wrapper.text()).toContain('yes')
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      await buttons.find((b) => b.text() === 'add_messenger_page').vm.$emit('click')
      expect(fns.create).toHaveBeenCalled()
      await buttons.find((b) => b.find('[name=pencil]').exists()).vm.$emit('click')
      expect(fns.edit).toHaveBeenCalled()
      await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(fns.remove).toHaveBeenCalled()
      await wrapper.find('#update-add-btn').trigger('click')
      await wrapper.find('#cancel-btn').trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      expect(fns.cancel).toHaveBeenCalled()
    })

    it('renders add header and "no" for a new disabled item', async () => {
      const wrapper = await mountWith('aiBot', { name: 'N', enabled: false })
      expect(wrapper.text()).toContain('add_module')
      expect(wrapper.text()).toContain('no')
    })

    it('renders the non-aiBot form, toggles enabled and submits', async () => {
      const wrapper = await mountWith('messagingApp')
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(false)
      expect(wrapper.findAllComponents({ name: 'FlotoFormItem' }).length).toBe(1)
      await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
      expect(wrapper.vm.$.setupState.formData.enabled).toBe(true)
      expect(wrapper.findAllComponents({ name: 'FlotoFormItem' }).length).toBe(2)
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(mockUpdateMessengerFromTicketApi).toHaveBeenCalledWith(
        expect.objectContaining({ enabled: true })
      )
      expect(wrapper.vm.$.setupState.formData.clientId).toBe('x')
    })
  })
})
