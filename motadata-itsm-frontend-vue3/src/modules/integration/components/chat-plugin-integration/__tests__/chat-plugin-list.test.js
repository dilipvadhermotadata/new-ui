import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('@motadata/ui', () => ({
  errorToast: vi.fn(),
  successToast: vi.fn(),
}))
vi.mock('../../../chat-plugin-api', () => ({
  getChatPluginListApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteChatPluginApi: vi.fn().mockResolvedValue({}),
}))

import ChatPluginList from '../chat-plugin-list.vue'
import { getChatPluginListApi, deleteChatPluginApi } from '../../../chat-plugin-api'
import { errorToast, successToast } from '@motadata/ui'

// Stubs that expose the listRef so refresh() can be exercised
const listStubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template: '<div class="stub-Crud"><slot name="add-controls" /></div>',
    methods: { refresh: vi.fn() },
  },
  FlotoAttachment: {
    name: 'FlotoAttachment',
    template: '<div class="stub-Attachment"><slot /></div>',
    emits: ['upload-start', 'upload-end', 'upload-done', 'change', 'upload-error'],
  },
  FlotoDeleteBtn: { template: '<button class="stub-Del" />' },
  MButton: { template: '<button class="stub-MBtn"><slot /></button>', props: ['loading', 'variant'] },
  MIcon: { template: '<i class="stub-MIcon" />', props: ['name'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
}

describe('ChatPluginList', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('renders without errors', () => {
    expect(shallowMount(ChatPluginList).exists()).toBe(true)
  })

  it('initializes uploading as false', () => {
    expect(shallowMount(ChatPluginList).vm.$.setupState.uploading).toBe(false)
  })

  it('has correct table columns', () => {
    const cols = shallowMount(ChatPluginList).vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toEqual(['name', 'actions'])
  })

  it('getChatList calls getChatPluginListApi', async () => {
    const wrapper = shallowMount(ChatPluginList)
    await wrapper.vm.$.setupState.getChatList(10, 0)
    expect(getChatPluginListApi).toHaveBeenCalledWith(10, 0)
  })

  it('deleteChatRegister calls deleteChatPluginApi with name', async () => {
    const wrapper = shallowMount(ChatPluginList)
    await wrapper.vm.$.setupState.deleteChatRegister({ name: 'my-plugin' })
    expect(deleteChatPluginApi).toHaveBeenCalledWith('my-plugin')
  })

  it('uploadDoneError shows error toast', () => {
    const wrapper = shallowMount(ChatPluginList)
    wrapper.vm.$.setupState.uploadDoneError('Upload failed')
    expect(errorToast).toHaveBeenCalledWith('Upload failed')
  })

  it('refresh is a function exposed on setup state', () => {
    const wrapper = shallowMount(ChatPluginList)
    expect(typeof wrapper.vm.$.setupState.refresh).toBe('function')
  })

  describe('full mount — template branches', () => {
    it('mounts with template rendered', () => {
      const wrapper = mount(ChatPluginList, { global: { stubs: listStubs } })
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
    })

    it('reacts to FlotoAttachment upload-start / upload-end', async () => {
      const wrapper = mount(ChatPluginList, { global: { stubs: listStubs } })
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      attachment.vm.$emit('upload-start')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.uploading).toBe(true)
      attachment.vm.$emit('upload-end')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.uploading).toBe(false)
    })

    it('uploadDoneSuccess fires successToast and triggers listRef.refresh', async () => {
      const wrapper = mount(ChatPluginList, { global: { stubs: listStubs } })
      const refreshSpy = vi.fn()
      // Real Crud is mounted; intercept refresh on the underlying instance
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.refresh = refreshSpy
      wrapper.vm.$.setupState.uploadDoneSuccess()
      expect(successToast).toHaveBeenCalled()
      expect(refreshSpy).toHaveBeenCalled()
    })

    it('FlotoAttachment change event invokes uploadDoneSuccess', async () => {
      const wrapper = mount(ChatPluginList, { global: { stubs: listStubs } })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.refresh = vi.fn()
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      attachment.vm.$emit('change')
      await wrapper.vm.$nextTick()
      expect(successToast).toHaveBeenCalled()
    })

    it('FlotoAttachment upload-error invokes uploadDoneError', async () => {
      const wrapper = mount(ChatPluginList, { global: { stubs: listStubs } })
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      attachment.vm.$emit('upload-error', 'Bad file')
      await wrapper.vm.$nextTick()
      expect(errorToast).toHaveBeenCalledWith('Bad file')
    })
  })
})
