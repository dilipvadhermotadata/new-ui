import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('@motadata/ui', () => ({
  errorToast: vi.fn(),
  successToast: vi.fn(),
}))
vi.mock('../../../report-plugin-api', () => ({
  getReportPluginListApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteReportPluginApi: vi.fn().mockResolvedValue({}),
}))

import ReportPluginList from '../report-plugin-list.vue'
import { getReportPluginListApi, deleteReportPluginApi } from '../../../report-plugin-api'
import { errorToast, successToast } from '@motadata/ui'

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
  MIcon: { template: '<i />', props: ['name'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
}

describe('ReportPluginList', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('renders without errors', () => {
    expect(shallowMount(ReportPluginList).exists()).toBe(true)
  })

  it('initializes uploading and testProcessing as false', () => {
    const wrapper = shallowMount(ReportPluginList)
    expect(wrapper.vm.$.setupState.uploading).toBe(false)
    expect(wrapper.vm.$.setupState.testProcessing).toBe(false)
  })

  it('has correct table columns', () => {
    const cols = shallowMount(ReportPluginList).vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toEqual(['name', 'actions'])
  })

  it('getPluginList calls getReportPluginListApi', async () => {
    const wrapper = shallowMount(ReportPluginList)
    await wrapper.vm.$.setupState.getPluginList(5, 0)
    expect(getReportPluginListApi).toHaveBeenCalledWith(5, 0)
  })

  it('deletePluginRegister calls deleteReportPluginApi with name', async () => {
    const wrapper = shallowMount(ReportPluginList)
    await wrapper.vm.$.setupState.deletePluginRegister({ name: 'report-plugin' })
    expect(deleteReportPluginApi).toHaveBeenCalledWith('report-plugin')
  })

  it('uploadDoneError shows error toast', () => {
    const wrapper = shallowMount(ReportPluginList)
    wrapper.vm.$.setupState.uploadDoneError('Failed')
    expect(errorToast).toHaveBeenCalledWith('Failed')
  })

  describe('full mount — template branches', () => {
    it('mounts with template rendered', () => {
      const wrapper = mount(ReportPluginList, { global: { stubs: listStubs } })
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
    })

    it('reacts to FlotoAttachment upload-start / upload-end', async () => {
      const wrapper = mount(ReportPluginList, { global: { stubs: listStubs } })
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      attachment.vm.$emit('upload-start')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.uploading).toBe(true)
      attachment.vm.$emit('upload-end')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.uploading).toBe(false)
    })

    it('FlotoAttachment change event invokes uploadDoneSuccess', async () => {
      const wrapper = mount(ReportPluginList, { global: { stubs: listStubs } })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.refresh = vi.fn()
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      attachment.vm.$emit('change')
      await wrapper.vm.$nextTick()
      expect(successToast).toHaveBeenCalled()
    })

    it('FlotoAttachment upload-error invokes uploadDoneError', async () => {
      const wrapper = mount(ReportPluginList, { global: { stubs: listStubs } })
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      attachment.vm.$emit('upload-error', 'Failed')
      await wrapper.vm.$nextTick()
      expect(errorToast).toHaveBeenCalledWith('Failed')
    })

    it('uploadDoneSuccess triggers refresh on listRef', () => {
      const wrapper = mount(ReportPluginList, { global: { stubs: listStubs } })
      const refreshSpy = vi.fn()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.refresh = refreshSpy
      wrapper.vm.$.setupState.uploadDoneSuccess()
      expect(successToast).toHaveBeenCalled()
      expect(refreshSpy).toHaveBeenCalled()
    })
  })
})
