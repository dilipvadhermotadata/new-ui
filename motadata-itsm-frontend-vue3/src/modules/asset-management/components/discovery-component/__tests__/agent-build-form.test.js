import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: { value: 'token' } }),
}))

vi.mock('@ui', () => ({ errorToast: vi.fn() }))

vi.mock('@/utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))

vi.mock('@/utils/object-difference', () => ({
  getChangedProperties: vi.fn(() => ({ changed: true })),
}))

vi.mock('../../../helpers/option-map', () => ({
  agentOsPlatformOptions: () => [{ key: 'windows', text: 'windows' }],
  agentBuildOptions: () => ({
    fields: [
      { label: 'l1', paramName: 'p1', supportedAgents: ['a1'] },
      { label: 'l2', paramName: 'p2', supportedAgents: ['a2'] },
    ],
  }),
}))

vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: () => [{ key: 'x86', text: 'x86' }],
}))

const updateAgentBuildApi = vi.fn(() => Promise.resolve({ build: [{ refFileName: 'r' }] }))
vi.mock('../../../api/agent-build-api', () => ({
  updateAgentBuildApi: (...a) => updateAgentBuildApi(...a),
}))

vi.mock('../preconfigured-build-action.vue', () => ({
  default: { name: 'PreconfiguredBuildAction', template: '<div />' },
}))

import AgentBuildForm from '../agent-build-form.vue'

const baseProps = () => ({
  formData: { platform: 'windows', arch: 'x86', p1: [{ build: [] }] },
  untouchedData: { platform: 'windows', arch: 'x86', p1: [{ build: [] }] },
  resetForm: vi.fn(),
  currentAgent: 'a1',
})

describe('AgentBuildForm', () => {
  it('mounts and exposes setup state', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.vm.$.setupState.agentBuildType.length).toBe(1)
  })

  it('agentBuildType returns [] when collapsibleColumnSelection is false', () => {
    const wrapper = shallowMount(AgentBuildForm, {
      props: { ...baseProps(), collapsibleColumnSelection: false },
    })
    expect(wrapper.vm.$.setupState.agentBuildType).toEqual([])
  })

  it('hasExistingBuild returns false when no agentType', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    expect(wrapper.vm.$.setupState.hasExistingBuild(null)).toBe(false)
  })

  it('hasExistingBuild returns true when build array has items', () => {
    const wrapper = shallowMount(AgentBuildForm, {
      props: {
        ...baseProps(),
        formData: { platform: 'windows', arch: 'x86', p1: [{ build: [{ id: 1 }] }] },
      },
    })
    expect(wrapper.vm.$.setupState.hasExistingBuild('p1')).toBe(true)
  })

  it('handleAttachmentChange with no payload does nothing', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    expect(wrapper.vm.$.setupState.handleAttachmentChange(null)).toBeUndefined()
  })

  it('handleAttachmentChange opens modal for new uploads', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    wrapper.vm.$.setupState.handleAttachmentChange({
      files: [{ originFileObj: {} }],
      agentType: 'p1',
    })
    expect(wrapper.vm.$.setupState.showUploadConfirmModal).toBe(true)
  })

  it('handleAttachmentChange uploads when files empty', async () => {
    updateAgentBuildApi.mockClear()
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    wrapper.vm.$.setupState.handleAttachmentChange({ files: [], agentType: 'p1' })
    await flushPromises()
    expect(updateAgentBuildApi).toHaveBeenCalled()
  })

  it('cancelPendingUpload resets state', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    wrapper.vm.$.setupState.pendingUploadPayload = { agentType: 'p1' }
    wrapper.vm.$.setupState.showUploadConfirmModal = true
    wrapper.vm.$.setupState.cancelPendingUpload()
    expect(wrapper.vm.$.setupState.showUploadConfirmModal).toBe(false)
    expect(wrapper.vm.$.setupState.pendingUploadPayload).toBeNull()
  })

  it('cancelPendingUpload without payload still resets', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    wrapper.vm.$.setupState.cancelPendingUpload()
    expect(wrapper.vm.$.setupState.pendingUploadPayload).toBeNull()
  })

  it('confirmPendingUpload calls uploadDoneSuccess', async () => {
    updateAgentBuildApi.mockClear()
    const props = baseProps()
    const wrapper = shallowMount(AgentBuildForm, { props })
    wrapper.vm.$.setupState.pendingUploadPayload = { agentType: 'p1', files: [] }
    await wrapper.vm.$.setupState.confirmPendingUpload()
    await flushPromises()
    expect(updateAgentBuildApi).toHaveBeenCalled()
  })

  it('confirmPendingUpload without payload resets state', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    wrapper.vm.$.setupState.pendingUploadPayload = null
    wrapper.vm.$.setupState.confirmPendingUpload()
    expect(wrapper.vm.$.setupState.pendingUploadPayload).toBeNull()
  })

  it('uploadDoneError increments render count', () => {
    const wrapper = shallowMount(AgentBuildForm, { props: baseProps() })
    wrapper.vm.$.setupState.uploadDoneError({ agentType: 'p1' }, 'err')
    expect(wrapper.vm.$.setupState.renderCountKey.p1).toBeGreaterThan(0)
  })
})

import { mount } from '@vue/test-utils'
import { errorToast } from '@ui'
import emitter from '@/utils/emitter'

describe('AgentBuildForm rendered template', () => {
  const passthrough = { template: '<div><slot /><slot name="trigger" /><slot name="menu" /></div>' }
  const Attachment = {
    name: 'FlotoAttachment',
    props: ['modelValue', 'onlyFileWithoutExtension', 'allowedExtensions'],
    emits: ['change', 'upload-error'],
    template: '<i />',
  }
  const Confirm = {
    name: 'FlotoConfirmModal',
    props: ['open'],
    emits: ['cancel', 'confirm'],
    template: '<div><slot name="message" /></div>',
  }
  const mountIt = (formData, extra = {}) => {
    const props = { ...baseProps(), formData, ...extra }
    return {
      props,
      wrapper: mount(AgentBuildForm, {
        props,
        global: {
          stubs: {
            MRow: passthrough,
            MCol: passthrough,
            MCollapse: passthrough,
            MCollapsePanel: passthrough,
            MDropdown: passthrough,
            MMenu: passthrough,
            MMenuItem: passthrough,
            FlotoFormItem: passthrough,
            FlotoDropdownPicker: true,
            FlotoDownloadLink: {
              name: 'FlotoDownloadLink',
              props: ['url', 'fileName'],
              template: '<i />',
            },
            FlotoAttachment: Attachment,
            FlotoConfirmModal: Confirm,
            PreconfiguredBuildAction: true,
          },
        },
      }),
    }
  }
  const build = [{ realName: 'a.msi', refFileName: 'ref1' }]

  beforeEach(() => {
    updateAgentBuildApi.mockClear()
    errorToast.mockClear()
    emitter.emit.mockClear()
  })

  it('windows platform restricts attachment to msi and shows download link for existing build', () => {
    const { wrapper } = mountIt({ platform: 'windows', arch: 'x86', p1: [{ build }] })
    const att = wrapper.findComponent(Attachment)
    expect(att.props('allowedExtensions')).toEqual(['msi'])
    expect(att.props('onlyFileWithoutExtension')).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).props('url')).toBe(
      '/download/file/ref1'
    )
  })

  it('mac platform allows only extensionless files', () => {
    const { wrapper } = mountIt({ platform: 'mac', arch: 'x86', p1: [{ build: [] }] })
    const att = wrapper.findComponent(Attachment)
    expect(att.props('allowedExtensions')).toEqual([])
    expect(att.props('onlyFileWithoutExtension')).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
  })

  it('other platform leaves extensions undefined', () => {
    const { wrapper } = mountIt({ platform: 'linux', arch: 'x86', p1: [{ build: [] }] })
    expect(wrapper.findComponent(Attachment).props('allowedExtensions')).toBeUndefined()
  })

  it('attachment change with new file opens confirm modal, confirm uploads and emits update', async () => {
    const { wrapper, props } = mountIt({ platform: 'windows', arch: 'x86', p1: [{ build: [] }] })
    wrapper.findComponent(Attachment).vm.$emit('change', [{ originFileObj: {} }])
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(Confirm).props('open')).toBe(true)
    wrapper.findComponent(Confirm).vm.$emit('confirm')
    await flushPromises()
    expect(updateAgentBuildApi).toHaveBeenCalledWith(
      expect.objectContaining({ platform: 'windows', arch: 'x86', agentType: 'p1' })
    )
    expect(props.resetForm).toHaveBeenCalled()
    expect(emitter.emit).toHaveBeenCalledWith('app:agent.build.updated')
    expect(wrapper.findComponent(Confirm).props('open')).toBe(false)
  })

  it('existing build with non-new files also asks for confirmation', () => {
    const { wrapper } = mountIt({ platform: 'windows', arch: 'x86', p1: [{ build }] })
    wrapper.findComponent(Attachment).vm.$emit('change', [{ status: 'done' }])
    expect(wrapper.vm.$.setupState.showUploadConfirmModal).toBe(true)
  })

  it('files without existing build and not new upload upload directly', async () => {
    const { wrapper } = mountIt({ platform: 'windows', arch: 'x86', p1: [{ build: [] }] })
    wrapper.findComponent(Attachment).vm.$emit('change', [{ status: 'done' }])
    await flushPromises()
    expect(updateAgentBuildApi).toHaveBeenCalled()
  })

  it('cancel on confirm modal resets the attachment', async () => {
    const { wrapper } = mountIt({ platform: 'windows', arch: 'x86', p1: [{ build: [] }] })
    wrapper.findComponent(Attachment).vm.$emit('change', [{ originFileObj: {} }])
    wrapper.findComponent(Confirm).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.renderCountKey.p1).toBe(2)
    expect(wrapper.vm.$.setupState.showUploadConfirmModal).toBe(false)
  })

  it('upload-error shows toast and re-renders', () => {
    const { wrapper } = mountIt({ platform: 'windows', arch: 'x86', p1: [{ build: [] }] })
    wrapper.findComponent(Attachment).vm.$emit('upload-error', { agentType: 'p1' })
    expect(errorToast).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.renderCountKey.p1).toBeGreaterThan(1)
  })

  it('failed update API re-renders the attachment and does not emit', async () => {
    updateAgentBuildApi.mockRejectedValueOnce(new Error('x'))
    const { wrapper } = mountIt({ platform: 'windows', arch: 'x86', p1: [{ build: [] }] })
    wrapper.findComponent(Attachment).vm.$emit('change', [])
    await flushPromises()
    expect(emitter.emit).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.renderCountKey.p1).toBeGreaterThan(0)
  })
})
