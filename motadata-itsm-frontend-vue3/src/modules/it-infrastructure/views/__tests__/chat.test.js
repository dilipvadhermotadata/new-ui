import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/modules/it-infrastructure/it-infrastructure-api', () => ({
  getChatConfigApi: vi.fn(() =>
    Promise.resolve({
      enabled: true,
      collaborationSupport: false,
      viewUserChatHistory: false,
      userFirstNameOnly: false,
      userIds: [],
      groupIds: [],
      timeout: 60,
      welcomeMessage: 'Welcome',
      missedMessage: 'Missed',
      fontFamily: 'Arial',
      chatLogo: [],
      chatFavicon: [],
    })
  ),
  updateChatConfigApi: vi.fn(() => Promise.resolve({ enabled: true })),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'admin' })),
  }),
}))

vi.mock('@/data/attachment.js', () => ({
  buildImageUrlFromRefFileName: vi.fn((name) => `/api/files/${name}`),
}))

vi.mock('@/utils/emitter.js', () => ({
  default: { emit: vi.fn() },
}))

vi.mock('@/components/data-picker/font-family-picker.vue', () => ({
  default: { name: 'FontFamilyPicker', template: '<div />' },
}))

import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs } from '../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import ChatView from '../chat.vue'
import {
  getChatConfigApi,
  updateChatConfigApi,
} from '@/modules/it-infrastructure/it-infrastructure-api'
import { buildImageUrlFromRefFileName } from '@/data/attachment.js'
import Bus from '@/utils/emitter.js'

describe('ChatView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    getChatConfigApi.mockResolvedValue({
      enabled: true,
      collaborationSupport: false,
      viewUserChatHistory: false,
      userFirstNameOnly: false,
      userIds: [],
      groupIds: [],
      timeout: 60,
      welcomeMessage: 'Welcome',
      missedMessage: 'Missed',
      fontFamily: 'Arial',
      chatLogo: [],
      chatFavicon: [],
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ChatView, {
      global: {
        stubs: {
          AdminPage: true,
          FlotoContentLoader: true,
          FlotoForm: true,
          FlotoFormItem: true,
          MSwitch: true,
          MRow: true,
          MCol: true,
          MDivider: true,
          MButton: true,
          MIcon: true,
          MTooltip: true,
          MInputGroup: true,
          MInputNumber: true,
          FlotoAttachment: true,
          FlotoLink: true,
          FlotoTechnicianPicker: true,
          FlotoTechnicianGroupPicker: true,
          FontFamilyPicker: true,
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getChatConfigApi on create', () => {
    shallowMount(ChatView, {
      global: {
        stubs: {
          AdminPage: true,
          FlotoContentLoader: true,
          FlotoForm: true,
          FlotoFormItem: true,
          MSwitch: true,
          MRow: true,
          MCol: true,
          MDivider: true,
          MButton: true,
          MIcon: true,
          MTooltip: true,
          MInputGroup: true,
          MInputNumber: true,
          FlotoAttachment: true,
          FlotoLink: true,
          FlotoTechnicianPicker: true,
          FlotoTechnicianGroupPicker: true,
          FontFamilyPicker: true,
        },
      },
    })
    expect(getChatConfigApi).toHaveBeenCalledOnce()
  })

  it('handleSubmit calls updateChatConfigApi', async () => {
    updateChatConfigApi.mockResolvedValue({ enabled: false })
    const wrapper = shallowMount(ChatView, {
      global: {
        stubs: {
          AdminPage: true,
          FlotoContentLoader: true,
          FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
          FlotoFormItem: true,
          MSwitch: true,
          MRow: true,
          MCol: true,
          MDivider: true,
          MButton: true,
          MIcon: true,
          MTooltip: true,
          MInputGroup: true,
          MInputNumber: true,
          FlotoAttachment: true,
          FlotoLink: true,
          FlotoTechnicianPicker: true,
          FlotoTechnicianGroupPicker: true,
          FontFamilyPicker: true,
        },
      },
    })
    await nextTick()
    // Trigger handleSubmit via vm
    await wrapper.vm.handleSubmit()
    expect(updateChatConfigApi).toHaveBeenCalled()
  })

  it('handleChangeImage sets chatLogoSrc when data has items', async () => {
    const wrapper = shallowMount(ChatView, {
      global: {
        stubs: {
          AdminPage: true,
          FlotoContentLoader: true,
          FlotoForm: true,
          FlotoFormItem: true,
          MSwitch: true,
          MRow: true,
          MCol: true,
          MDivider: true,
          MButton: true,
          MIcon: true,
          MTooltip: true,
          MInputGroup: true,
          MInputNumber: true,
          FlotoAttachment: true,
          FlotoLink: true,
          FlotoTechnicianPicker: true,
          FlotoTechnicianGroupPicker: true,
          FontFamilyPicker: true,
        },
      },
    })
    await nextTick()
    wrapper.vm.handleChangeImage([{ refFileName: 'logo.png' }], 'chatLogo')
    expect(buildImageUrlFromRefFileName).toHaveBeenCalledWith('logo.png')
  })

  it('handleChangeImage clears image src when data is empty', async () => {
    const wrapper = shallowMount(ChatView, {
      global: {
        stubs: {
          AdminPage: true,
          FlotoContentLoader: true,
          FlotoForm: true,
          FlotoFormItem: true,
          MSwitch: true,
          MRow: true,
          MCol: true,
          MDivider: true,
          MButton: true,
          MIcon: true,
          MTooltip: true,
          MInputGroup: true,
          MInputNumber: true,
          FlotoAttachment: true,
          FlotoLink: true,
          FlotoTechnicianPicker: true,
          FlotoTechnicianGroupPicker: true,
          FontFamilyPicker: true,
        },
      },
    })
    await nextTick()
    wrapper.vm.handleChangeImage([], 'chatLogo')
    expect(wrapper.vm.formData.chatLogoSrc).toBeUndefined()
  })

  const baseStubs = {
    AdminPage: true,
    FlotoContentLoader: true,
    FlotoForm: true,
    FlotoFormItem: true,
    MSwitch: true,
    MRow: true,
    MCol: true,
    MDivider: true,
    MButton: true,
    MIcon: true,
    MTooltip: true,
    MInputGroup: true,
    MInputNumber: true,
    FlotoAttachment: true,
    FlotoLink: true,
    FlotoTechnicianPicker: true,
    FlotoTechnicianGroupPicker: true,
    FontFamilyPicker: true,
  }

  it('loading starts as true', () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('loading is false after API resolves', async () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    await nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit sets processing to true during submit', async () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('handleSubmit clears processing after success', async () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    await wrapper.vm.handleSubmit()
    await nextTick()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit updates formData with API response', async () => {
    updateChatConfigApi.mockResolvedValueOnce({ enabled: false, newField: 'X' })
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    await wrapper.vm.handleSubmit()
    await nextTick()
    expect(wrapper.vm.formData.newField).toBe('X')
  })

  it('handleSubmit emits chat_config_updated event', async () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    await wrapper.vm.handleSubmit()
    expect(Bus.emit).toHaveBeenCalledWith('chat_config_updated')
  })

  it('handleChangeImage stores image src under propKeySrc', async () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    wrapper.vm.handleChangeImage([{ refFileName: 'fav.ico' }], 'chatFavicon')
    expect(wrapper.vm.formData.chatFaviconSrc).toBe('/api/files/fav.ico')
  })

  it('handleChangeImage preserves other formData fields', async () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    wrapper.vm.handleChangeImage([{ refFileName: 'logo.png' }], 'chatLogo')
    expect(wrapper.vm.formData.enabled).toBe(true)
  })

  it('formData is populated after API resolves', async () => {
    const wrapper = shallowMount(ChatView, { global: { stubs: baseStubs } })
    await nextTick()
    await nextTick()
    expect(wrapper.vm.formData.enabled).toBe(true)
    expect(wrapper.vm.formData.welcomeMessage).toBe('Welcome')
  })

  describe('rendered form', () => {
    const selectItem = vi.fn()
    const mountFull = async () => {
      const wrapper = fullMount(ChatView, {
        global: {
          stubs: {
            ...slotStubs(
              [
                'AdminPage',
                'FlotoContentLoader',
                'FlotoForm',
                'FlotoFormItem',
                'MRow',
                'MCol',
                'MDivider',
                'MButton',
                'MTooltip',
                'MIcon',
                'MInputGroup',
                'FlotoLink',
                'FlotoAttachment',
                'MSwitch',
              ],
              {}
            ),
            FontFamilyPicker: slotStubs(['FontFamilyPicker'], {
              FontFamilyPicker: { item: { key: 'Arial', text: 'Arial Text' }, selectItem },
            }).FontFamilyPicker,
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    it('toggles every switch into formData', async () => {
      const wrapper = await mountFull()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(switches).toHaveLength(4)
      const keys = ['enabled', 'collaborationSupport', 'viewUserChatHistory', 'userFirstNameOnly']
      for (const [i, key] of keys.entries()) {
        await switches[i].vm.$emit('change', i % 2 === 0 ? false : true)
        expect(wrapper.vm.formData[key]).toBe(i % 2 !== 0)
      }
    })

    it('renders font menu item and selects it on click', async () => {
      const wrapper = await mountFull()
      const item = wrapper.find('.dropdown-item')
      expect(item.text()).toBe('Arial Text')
      await item.trigger('click')
      expect(selectItem).toHaveBeenCalledWith({ key: 'Arial', text: 'Arial Text' })
    })

    it('shows previews and updates src when attachments change', async () => {
      getChatConfigApi.mockResolvedValueOnce({
        enabled: true,
        chatLogo: [{ refFileName: 'a' }],
        chatFavicon: [{ refFileName: 'b' }],
      })
      const wrapper = await mountFull()
      expect(wrapper.findAll('img')).toHaveLength(2)
      const attachments = wrapper.findAllComponents({ name: 'FlotoAttachment' })
      await attachments[0].vm.$emit('change', [{ refFileName: 'new-logo' }])
      await attachments[1].vm.$emit('change', [])
      expect(wrapper.vm.formData.chatLogoSrc).toBe('/api/files/new-logo')
      expect(wrapper.vm.formData.chatFaviconSrc).toBeUndefined()
    })

    it('submits the form through the FlotoForm submit event', async () => {
      const wrapper = await mountFull()
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(updateChatConfigApi).toHaveBeenCalled()
      expect(Bus.emit).toHaveBeenCalledWith('chat_config_updated')
    })
  })
})
