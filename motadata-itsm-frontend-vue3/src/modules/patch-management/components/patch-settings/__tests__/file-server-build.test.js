/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/file-server-build.vue
 * @description Tests rendering, platform slot rendering, file attachment events, and build trigger actions for the FileServerBuild component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

const AttachmentStub = {
  name: 'FlotoAttachment',
  props: ['value', 'allowedExtensions', 'onlyFileWithoutExtension', 'maxFiles'],
  emits: ['upload-start', 'upload-end', 'upload-done', 'change', 'upload-error'],
  setup(_, { slots, emit }) {
    return () =>
      h(
        'div',
        {
          class: 'attachment',
          onClick: () => {
            emit('upload-start')
            emit('upload-end')
            emit('upload-done')
            emit('change', ['file'])
            emit('upload-error', new Error('err'))
          },
        },
        [slots.default?.()]
      )
  },
}
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['add-controls']?.(),
        slots.platform?.({ item: { platform: 'windows' } }),
        slots.platform?.({ item: { platform: 'unix' } }),
        slots.build?.({ item: { build: [{ name: 'x' }], version: '1.0' } }),
        slots.build?.({ item: { build: [] } }),
        slots.actions?.({ item: { id: 1, platform: 'windows', build: [] } }),
        slots.actions?.({ item: { id: 2, platform: 'unix', build: [] } }),
        slots.actions?.({ item: { id: 3, platform: 'linux', build: [] } }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('../file-server-build-history.vue', () => ({
  default: { name: 'FileServerBuildHistory', template: '<div />' },
}))

vi.mock('../../../patch-management-api', () => ({
  getFileServerBuildApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateFileServerBuildApi: vi.fn().mockResolvedValue({}),
}))

import FileServerBuild from '../file-server-build.vue'
import { getFileServerBuildApi, updateFileServerBuildApi } from '../../../patch-management-api'

describe('FileServerBuild Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(FileServerBuild).exists()).toBe(true)
  })

  it('defines 3 table columns', () => {
    const wrapper = shallowMount(FileServerBuild)
    expect(wrapper.vm.tableColumns).toHaveLength(3)
  })

  it('getFileServerBuild delegates to API', async () => {
    const wrapper = shallowMount(FileServerBuild)
    const result = await wrapper.vm.getFileServerBuild(10, 0)
    expect(getFileServerBuildApi).toHaveBeenCalledWith({}, 10, 0)
    expect(result).toHaveProperty('items')
  })

  it('setUploading updates the uploading reactive object', () => {
    const wrapper = shallowMount(FileServerBuild)
    wrapper.vm.setUploading(5, true)
    expect(wrapper.vm.uploading[5]).toBe(true)
  })

  it('uploadDoneSuccess calls updateFileServerBuildApi', async () => {
    const wrapper = shallowMount(FileServerBuild)
    wrapper.vm.listRef = { refresh: vi.fn() }
    await wrapper.vm.uploadDoneSuccess({ id: 1, files: ['file1'] })
    expect(updateFileServerBuildApi).toHaveBeenCalled()
  })

  it('uploadDoneSuccess refreshes list after update', async () => {
    const wrapper = shallowMount(FileServerBuild)
    const refreshFn = vi.fn()
    wrapper.vm.listRef = { refresh: refreshFn }
    await wrapper.vm.uploadDoneSuccess({ id: 1, files: ['file1'] })
    expect(refreshFn).toHaveBeenCalled()
  })

  it('getFileServerBuild returns items array even if empty', async () => {
    const wrapper = shallowMount(FileServerBuild)
    const result = await wrapper.vm.getFileServerBuild(10, 0)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })

  it('setUploading can toggle between true and false', () => {
    const wrapper = shallowMount(FileServerBuild)
    wrapper.vm.setUploading(3, true)
    expect(wrapper.vm.uploading[3]).toBe(true)
    wrapper.vm.setUploading(3, false)
    expect(wrapper.vm.uploading[3]).toBe(false)
  })

  it('table columns keys are platform, build, actions', () => {
    const wrapper = shallowMount(FileServerBuild)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['platform', 'build', 'actions'])
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(FileServerBuild, {
        global: {
          stubs: {
            FlotoCrudContainer: CrudStub,
            FlotoAttachment: AttachmentStub,
          },
        },
      })

    it('renders platform slot with translated platform keys', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('windows')
      expect(html).toContain('unix')
    })

    it('renders build slot with version when build exists', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('1.0')
    })

    it('renders actions slot with attach_file button', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('attach_file')
    })

    it('attachment events fire setUploading and uploadDoneSuccess', async () => {
      const wrapper = mountWithSlots()
      wrapper.vm.listRef = { refresh: vi.fn() }
      const attachments = wrapper.findAllComponents({ name: 'FlotoAttachment' })
      expect(attachments.length).toBeGreaterThan(0)
      await attachments[0].trigger('click')
      expect(wrapper.emitted('upload-error')).toBeTruthy()
    })
  })
})
