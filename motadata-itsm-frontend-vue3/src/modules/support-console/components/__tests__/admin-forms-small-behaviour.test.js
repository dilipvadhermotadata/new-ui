import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { ctl } = vi.hoisted(() => ({
  ctl: { available: null, getLog: null, updateLog: null, toast: { ok: null, err: null } },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}|${Object.values(p).join(',')}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.available }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (n) => `/route/${n}` }),
}))
vi.mock('../../support-console-api', () => ({
  getLogInfoApi: (...a) => ctl.getLog(...a),
  updateLogInfoApi: (...a) => ctl.updateLog(...a),
}))
vi.mock('@ui', async (importOriginal) => ({
  ...(await importOriginal()),
  errorToast: (...a) => ctl.toast.err(...a),
  successToast: (...a) => ctl.toast.ok(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import DataArchivingList from '../data-archiving-list.vue'
import LogDownloadConfig from '../log-download-config.vue'
import ProductLicenseUploader from '../product-license-uploader.vue'

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const stubComp = (name, props = []) =>
  defineComponent({
    name,
    props,
    emits: ['updated'],
    setup: (p) => () => h('div', { class: name }, p.moduleName ?? ''),
  })

describe('DataArchivingList', () => {
  const stubs = {
    AutoArchive: stubComp('AutoArchive', ['moduleName']),
    AutoPurge: stubComp('AutoPurge', ['moduleName']),
    AssetChangeLogArchive: stubComp('AssetChangeLogArchive'),
    RdpConfigOldRecording: stubComp('RdpConfigOldRecording'),
    CleanRdpRecording: stubComp('CleanRdpRecording'),
    FlotoModuleTabs: defineComponent({
      name: 'FlotoModuleTabs',
      props: ['modelValue', 'availableModules', 'additionalModules'],
      emits: ['change'],
      setup: () => () => h('div', { class: 'tabs' }),
    }),
  }
  const mountIt = (available = ['request']) => {
    ctl.available = ref(available)
    const w = mountWithPlugins(DataArchivingList, { global: { stubs } })
    wrappers.push(w)
    return w
  }
  const tabs = (w) => w.findComponent({ name: 'FlotoModuleTabs' })

  it('starts on request with archive and purge rules for it', () => {
    const w = mountIt()
    expect(w.find('.AutoArchive').text()).toBe('request')
    expect(w.find('.AutoPurge').text()).toBe('request')
    expect(w.text()).toContain('value_module_auto_archiving_rules|request')
    expect(w.text()).toContain('value_auto_purging_rules|request')
  })

  it('offers the email tab only when the request module is licensed', () => {
    expect(tabs(mountIt(['request'])).props('additionalModules')).toEqual([
      { moduleName: 'email', text: 'email' },
    ])
    expect(tabs(mountIt(['asset'])).props('additionalModules')).toBeUndefined()
    expect(tabs(mountIt(null)).props('additionalModules')).toBeUndefined()
  })

  it('lists the archivable modules on the tab bar', () => {
    expect(tabs(mountIt()).props('availableModules')).toEqual([
      'request',
      'problem',
      'change',
      'release',
      'project',
      'asset',
    ])
  })

  it('shows asset change log and RDP rules for the asset tab', async () => {
    const w = mountIt()
    tabs(w).vm.$emit('change', 'asset')
    await w.vm.$nextTick()
    expect(w.find('.AssetChangeLogArchive').exists()).toBe(true)
    expect(w.find('.RdpConfigOldRecording').exists()).toBe(true)
    expect(w.find('.CleanRdpRecording').exists()).toBe(true)
    expect(w.find('.AutoArchive').exists()).toBe(false)
  })

  it('shows incoming and outgoing audit purge rules for the email tab', async () => {
    const w = mountIt()
    tabs(w).vm.$emit('change', 'email')
    await w.vm.$nextTick()
    expect(w.findAll('.AutoPurge').map((e) => e.text())).toEqual([
      'email_incoming_admin_audit',
      'email_outgoing_admin_audit',
    ])
    expect(w.find('.AutoArchive').exists()).toBe(false)
  })

  it('re-selecting the current tab changes nothing', async () => {
    const w = mountIt()
    const before = w.vm.$.setupState.renderCount
    tabs(w).vm.$emit('change', 'request')
    expect(w.vm.$.setupState.renderCount).toBe(before)
  })

  it('remounts the RDP rules after one of them reports an update', async () => {
    const w = mountIt()
    tabs(w).vm.$emit('change', 'asset')
    await w.vm.$nextTick()
    const before = w.vm.$.setupState.renderCount
    w.findComponent({ name: 'RdpConfigOldRecording' }).vm.$emit('updated')
    expect(w.vm.$.setupState.renderCount).toBe(before + 1)
  })
})

describe('LogDownloadConfig', () => {
  const mountIt = async () => {
    const w = mountWithPlugins(LogDownloadConfig)
    wrappers.push(w)
    await flushPromises()
    return w
  }
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    ctl.getLog = vi.fn().mockResolvedValue({ level: 'INFO' })
    ctl.updateLog = vi.fn().mockResolvedValue({})
  })
  afterEach(() => vi.restoreAllMocks())

  it('loads the current level, offers four levels and links cancel to admin', async () => {
    const w = await mountIt()
    const picker = w.findComponent({ name: 'FlotoDropdownPicker' })
    expect(w.vm.$.setupState.formData).toEqual({ level: 'INFO' })
    expect(w.vm.$.setupState.logLevelOptions().map((o) => o.key)).toEqual([
      'TRACE',
      'DEBUG',
      'INFO',
      'ERROR',
    ])
    expect(picker.exists()).toBe(true)
    expect(w.vm.$.setupState.adminRoute).toBe('/route/admin')
  })

  it('stops loading and logs when the fetch fails', async () => {
    ctl.getLog.mockRejectedValue(new Error('boom'))
    const w = await mountIt()
    expect(w.vm.$.setupState.loading).toBe(false)
    expect(console.error).toHaveBeenCalled()
  })

  it('saves the picked level and reloads', async () => {
    const w = await mountIt()
    w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'ERROR')
    await w.vm.$nextTick()
    ctl.getLog.mockResolvedValue({ level: 'ERROR' })
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(ctl.updateLog).toHaveBeenCalledWith({ level: 'ERROR' })
    expect(ctl.getLog).toHaveBeenCalledTimes(2)
  })

  it('does not reload when saving fails', async () => {
    ctl.updateLog.mockRejectedValue(new Error('nope'))
    const w = await mountIt()
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(ctl.getLog).toHaveBeenCalledTimes(1)
    expect(console.error).toHaveBeenCalled()
  })
})

describe('ProductLicenseUploader', () => {
  const mountIt = () => {
    const w = mountWithPlugins(ProductLicenseUploader, {
      global: {
        stubs: {
          FlotoAttachment: defineComponent({
            name: 'FlotoAttachment',
            props: ['uploadApi', 'allowedExtensions', 'maxFiles'],
            emits: ['change', 'upload-error', 'upload-start'],
            setup:
              (_, { slots }) =>
              () =>
                h('div', slots.default?.()),
          }),
        },
      },
    })
    wrappers.push(w)
    return w
  }
  const att = (w) => w.findComponent({ name: 'FlotoAttachment' })

  beforeEach(() => {
    ctl.toast = { ok: vi.fn(), err: vi.fn() }
  })

  it('accepts a single .lic file and uploads to the license endpoint', () => {
    const w = mountIt()
    expect(att(w).props()).toMatchObject({
      uploadApi: '/api/license/upload',
      allowedExtensions: ['lic'],
      maxFiles: 1,
    })
  })

  it('shows the busy state from upload start until success, then toasts', async () => {
    const w = mountIt()
    expect(w.find('.stub-MIcon').exists()).toBe(true)
    att(w).vm.$emit('upload-start')
    await w.vm.$nextTick()
    expect(w.find('.stub-MIcon').exists()).toBe(false)
    att(w).vm.$emit('change')
    await w.vm.$nextTick()
    expect(w.find('.stub-MIcon').exists()).toBe(true)
    expect(ctl.toast.ok).toHaveBeenCalledWith('file_uploaded|license_file')
  })

  it('clears the busy state and shows the error on failure', async () => {
    const w = mountIt()
    att(w).vm.$emit('upload-start')
    att(w).vm.$emit('upload-error', 'Invalid license')
    await w.vm.$nextTick()
    expect(ctl.toast.err).toHaveBeenCalledWith('Invalid license')
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('keeps the dormant confirm handler from opening a modal', () => {
    const w = mountIt()
    w.vm.$.setupState.handleConfirmAction('CODE')
    expect(w.vm.$.setupState.showModal).toBe(false)
    expect(w.vm.$.setupState.supportCode).toBe('CODE')
  })
})
