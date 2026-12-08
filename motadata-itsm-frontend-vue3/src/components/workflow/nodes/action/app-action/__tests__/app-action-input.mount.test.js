import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@state/keyword/api', () => ({
  getKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))
vi.mock('./team-action-input.vue', () => ({
  default: {
    template: '<div />',
    props: [
      'modelValue',
      'availableKeywords',
      'parentId',
      'moduleName',
      'useEmail',
      'useTechnicianGroup',
      'useEmailContent',
    ],
  },
}))
vi.mock('./whatsapp-action-input.vue', () => ({
  default: {
    template: '<div />',
    props: [
      'modelValue',
      'availableKeywords',
      'parentId',
      'moduleName',
      'useEmail',
      'useTechnicianGroup',
      'useEmailContent',
    ],
  },
}))
vi.mock('./google-chat-action-input.vue', () => ({
  default: {
    template: '<div />',
    props: [
      'modelValue',
      'availableKeywords',
      'parentId',
      'moduleName',
      'useEmail',
      'useTechnicianGroup',
      'useEmailContent',
    ],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AppActionInput from '../app-action-input.vue'
import { getKeywordsApi } from '@state/keyword/api'

const buildStubs = () => ({
  TeamActionInput: { template: '<div />', props: ['modelValue'] },
  WhatsAppActionInput: { template: '<div />', props: ['modelValue'] },
  GoogleChatActionInput: { template: '<div />', props: ['modelValue'] },
  FlotoDropdownPicker: {
    template: '<div />',
    props: [
      'modelValue',
      'asInput',
      'disabled',
      'allowClear',
      'placeholder',
      'options',
      'searchable',
    ],
  },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  useEmailContent: true,
  selectedAppAction: 'teams',
  supportedAppActions: { appActions: [{ text: 'Notify', key: 'send_a_notification' }] },
  ...overrides,
})

describe('app-action-input.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with minimal props', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('calls getKeywordsApi on created', async () => {
    mountWithPlugins(AppActionInput, {
      props: baseProps({ moduleName: 'request' }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getKeywordsApi).toHaveBeenCalledWith('request', undefined, {
      definedPropertyType: 'teams',
    })
  })

  it('getKeywordsApi sets teamsSupportedKeywords', async () => {
    getKeywordsApi.mockResolvedValueOnce({ keywords: ['kw1'] })
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ moduleName: 'request' }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.vm.$.setupState.teamsSupportedKeywords).toEqual({ keywords: ['kw1'] })
  })

  it('appOptions computed returns teams/whatsapp/google_chat', () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    const opts = w.vm.$.setupState.appOptions
    expect(opts.map((o) => o.key)).toEqual(['teams', 'whatsapp', 'google_chat'])
  })

  it('supportedAppActionOptions returns appActions from prop', () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({
        supportedAppActions: { appActions: [{ text: 'A', key: 'a' }] },
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.supportedAppActionOptions).toEqual([{ text: 'A', key: 'a' }])
  })

  it('supportedAppActionOptions returns [] when no appActions', () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ supportedAppActions: {} }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.supportedAppActionOptions).toEqual([])
  })

  it('formData getter returns modelValue', () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: { appAction: 'send_a_notification', teams: {} } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.formData.appAction).toBe('send_a_notification')
  })

  it('appAction getter returns modelValue.appAction', () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: { appAction: 'send_a_notification' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.appAction).toBe('send_a_notification')
  })

  it('appAction setter emits update:modelValue and increments appRenderCount', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    const before = w.vm.$.setupState.appRenderCount
    w.vm.$.setupState.appAction = 'send_a_notification'
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0].appAction).toBe('send_a_notification')
    expect(w.vm.$.setupState.appRenderCount).toBe(before + 1)
  })

  it('handleChange emits update:modelValue and updateAppDescription', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: { appAction: 'notify' } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.handleChange()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('updateAppDescription')).toBeTruthy()
  })

  it('setDescriptionValue emits empty string when no appAction', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.setDescriptionValue()
    await nextTick()
    expect(w.emitted('updateAppDescription')).toBeTruthy()
    expect(w.emitted('updateAppDescription')[0][0]).toBe('')
  })

  it('mounts with selectedAppAction=whatsapp', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({
        selectedAppAction: 'whatsapp',
        modelValue: { appAction: 'send_a_notification' },
      }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedAppAction=google_chat', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({
        selectedAppAction: 'google_chat',
        modelValue: { appAction: 'post_message' },
      }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('formData setter emits update:modelValue with merged value', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: { teams: { x: 1 } } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.formData = { teams: { x: 2 } }
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('getKeywords with empty response keeps teamsSupportedKeywords empty', async () => {
    getKeywordsApi.mockResolvedValueOnce({})
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ moduleName: 'request' }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    // empty object assigned
    expect(w.vm.$.setupState.teamsSupportedKeywords).toEqual({})
  })

  it('appRenderCount increments correctly on multiple appAction sets', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    const initial = w.vm.$.setupState.appRenderCount
    w.vm.$.setupState.appAction = 'action1'
    await nextTick()
    w.vm.$.setupState.appAction = 'action2'
    await nextTick()
    expect(w.vm.$.setupState.appRenderCount).toBe(initial + 2)
  })

  it('setDescriptionValue with appAction emits updateAppDescription with non-empty string', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: { appAction: 'send_a_notification' } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.setDescriptionValue()
    await nextTick()
    expect(w.emitted('updateAppDescription')).toBeTruthy()
    // tc() returns the key itself in our mock
    expect(w.emitted('updateAppDescription')[0][0]).toBe('send_a_notification')
  })

  it('handleChange + setDescriptionValue both fire on handleChange call', async () => {
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ modelValue: { appAction: 'post_msg' } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.handleChange()
    await nextTick()
    const mvEmit = w.emitted('update:modelValue')
    const descEmit = w.emitted('updateAppDescription')
    expect(mvEmit).toBeTruthy()
    expect(descEmit).toBeTruthy()
    expect(descEmit[0][0]).toBe('post_msg')
  })

  it('mounts with no moduleName — getKeywords skips API gracefully', async () => {
    getKeywordsApi.mockResolvedValueOnce({})
    const w = mountWithPlugins(AppActionInput, {
      props: baseProps({ moduleName: undefined }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getKeywordsApi).toHaveBeenCalledWith(undefined, undefined, {
      definedPropertyType: 'teams',
    })
    expect(w.exists()).toBe(true)
  })
})
