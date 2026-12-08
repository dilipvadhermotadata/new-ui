import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { ctl } = vi.hoisted(() => ({ ctl: { license: null, allowed: null, reindex: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.license }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: ctl.allowed }),
}))
vi.mock('../../support-console-api', () => ({ reindexApi: (...a) => ctl.reindex(...a) }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import DataIndexingList from '../data-indexing-list.vue'

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})
const mountIt = (license, allowed = []) => {
  ctl.license = ref(license)
  ctl.allowed = ref(allowed)
  const w = mountWithPlugins(DataIndexingList)
  wrappers.push(w)
  return w
}
const keys = (w) => w.vm.$.setupState.allAvailableModules.map((m) => m.key)

describe('DataIndexingList module options', () => {
  beforeEach(() => {
    ctl.reindex = vi.fn().mockResolvedValue({})
  })

  it('always offers announcements and user data, even with no license data', () => {
    expect(keys(mountIt(null, null))).toEqual(['announcement', 'user_data'])
  })

  it('adds only the licensed ITSM modules', () => {
    expect(keys(mountIt(['request', 'cmdb']))).toEqual([
      'request',
      'cmdb',
      'announcement',
      'user_data',
    ])
  })

  it('splits an asset license into its four asset types', () => {
    expect(keys(mountIt(['asset']))).toEqual([
      'asset_hardware',
      'asset_software',
      'asset_non_it',
      'asset_consumable',
      'announcement',
      'user_data',
    ])
  })

  it('adds survey and knowledge by permission, and organizational data by AI Studio', () => {
    const result = keys(
      mountIt(['ai_studio'], ['admin.user_survey_management', 'admin.knowledge_management'])
    )
    expect(result).toEqual([
      'user_survey',
      'knowledge',
      'announcement',
      'user_data',
      'organizational_data',
    ])
  })

  it('offers every license-gated module when everything is licensed', () => {
    const all = [
      'request',
      'problem',
      'change',
      'release',
      'asset',
      'cmdb',
      'task',
      'contract',
      'purchase',
      'project',
      'ai_studio',
    ]
    expect(keys(mountIt(all))).toEqual([
      'request',
      'problem',
      'change',
      'release',
      'asset_hardware',
      'asset_software',
      'asset_non_it',
      'asset_consumable',
      'cmdb',
      'task',
      'contract',
      'purchase',
      'project',
      'announcement',
      'user_data',
      'organizational_data',
    ])
  })

  it('select-all accepts a native event or a plain boolean', () => {
    const w = mountIt(['request'])
    w.vm.$.setupState.handleSelectAll({ target: { checked: true } })
    expect(w.vm.$.setupState.selectedModules).toEqual(['request', 'announcement', 'user_data'])
    w.vm.$.setupState.handleSelectAll(false)
    expect(w.vm.$.setupState.selectedModules).toEqual([])
  })

  it('ticks and clears select-all as the selection reaches or leaves full', async () => {
    const w = mountIt([])
    w.vm.$.setupState.selectedModules = ['announcement', 'user_data']
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.selectedAll).toBe(true)
    w.vm.$.setupState.selectedModules = ['announcement']
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.selectedAll).toBe(false)
  })

  it('maps user data and organizational data to their index names when reindexing', async () => {
    const w = mountIt(['request', 'ai_studio'])
    w.vm.$.setupState.selectedModules = ['request', 'user_data', 'organizational_data']
    w.vm.$.setupState.handleSubmitReindex()
    const sent = ctl.reindex.mock.calls[0][0]
    expect(sent.slice(0, 3)).toEqual(['request', 'user', 'user_group'])
    expect(sent).toContain('software_type')
    expect(sent).not.toContain('user_data')
    expect(sent).not.toContain('organizational_data')
  })

  it('clears the selection and closes the form after a successful reindex', async () => {
    const w = mountIt(['request'])
    w.vm.$.setupState.isOpen = true
    w.vm.$.setupState.selectedModules = ['request']
    w.vm.$.setupState.handleSubmitReindex()
    expect(w.vm.$.setupState.reindexProcessing).toBe(true)
    await flushPromises()
    expect(w.vm.$.setupState.reindexProcessing).toBe(false)
    expect(w.vm.$.setupState.selectedModules).toEqual([])
    expect(w.vm.$.setupState.isOpen).toBe(false)
  })

  it('announces the trigger and opens the form after 300ms', () => {
    vi.useFakeTimers()
    const w = mountIt(['request'])
    w.vm.$.setupState.triggerAction()
    expect(w.emitted('trigger')).toHaveLength(1)
    expect(w.vm.$.setupState.isOpen).toBe(false)
    vi.advanceTimersByTime(300)
    expect(w.vm.$.setupState.isOpen).toBe(true)
  })
})
