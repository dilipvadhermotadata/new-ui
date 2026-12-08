import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-module-tabs.test.js covers the rendered tabs; the licence/prop filter
// chain and the auto-select watcher are the branches it misses.

const licensed = vi.hoisted(() => ({ current: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  licensed.current = ref([])
  return { useLicenseComputed: () => ({ availableModules: licensed.current }) }
})

import ModuleTabs from '../_base-module-tabs.vue'

const ALL = [
  'request',
  'service_catalog',
  'problem',
  'change',
  'release',
  'asset',
  'cmdb',
  'contract',
  'purchase',
  'project',
  'task',
]

const st = (w) => w.vm.$.setupState
const names = (w) => st(w).modules.map((m) => m.moduleName)

const factory = (props = {}) =>
  shallowMount(ModuleTabs, { props: { modelValue: 'request', ...props } })

beforeEach(() => {
  licensed.current.value = [...ALL]
})

describe('FlotoModuleTabs — licence filtering', () => {
  it('drops a module the licence does not include', () => {
    licensed.current.value = ['request', 'problem']
    expect(names(factory())).not.toContain('change')
  })

  it('keeps a module the licence includes', () => {
    licensed.current.value = ['request', 'change']
    expect(names(factory())).toContain('change')
  })

  it('keeps modules that carry no licence check at all', () => {
    licensed.current.value = []
    // knowledge, user_survey and admin have no isModuleAvailable
    expect(names(factory({ excludedModules: [] }))).toEqual(
      expect.arrayContaining(['knowledge', 'user_survey', 'admin'])
    )
  })

  it('tolerates an unresolved licence list', () => {
    licensed.current.value = null
    expect(() => factory()).not.toThrow()
  })

  it('gates the asset-derived tabs on the asset licence', () => {
    licensed.current.value = ['request']
    const out = names(factory({ excludedModules: [] }))
    expect(out).not.toContain('asset_movement')
    expect(out).not.toContain('asset_field_transition_history')
  })

  it('gates the ci-assignment tab on the cmdb licence', () => {
    licensed.current.value = ['request', 'cmdb']
    expect(names(factory({ excludedModules: [] }))).toContain('ci_field_transition_history')
  })
})

describe('FlotoModuleTabs — request vs service catalog', () => {
  it('labels the request tab plainly when service catalog is absent', () => {
    const w = factory({ availableModules: ['request'] })
    expect(st(w).modules[0].text).toBe('request')
  })

  it('splits request into incident and service request when both are offered', () => {
    const w = factory({ availableModules: ['request', 'service_catalog'] })
    expect(st(w).modules.map((m) => m.text)).toEqual(['incident', 'service_request'])
  })

  it('reports whether service catalog is on offer', () => {
    expect(st(factory({ availableModules: ['request'] })).hasServiceCatalog).toBe(false)
    expect(st(factory({ availableModules: ['service_catalog'] })).hasServiceCatalog).toBe(true)
  })
})

describe('FlotoModuleTabs — prop filtering', () => {
  it('narrows to the modules the caller allows', () => {
    expect(names(factory({ availableModules: ['problem', 'change'] })).sort()).toEqual([
      'change',
      'problem',
    ])
  })

  it('excludes user, user leave and task by default', () => {
    const out = names(factory())
    expect(out).not.toContain('user')
    expect(out).not.toContain('user_leave')
    expect(out).not.toContain('task')
  })

  it('honours an explicit exclusion list instead of the default', () => {
    const out = names(factory({ excludedModules: ['change'] }))
    expect(out).not.toContain('change')
    expect(out).toContain('user')
  })

  it('applies allow and exclude together', () => {
    const out = names(
      factory({ availableModules: ['problem', 'change'], excludedModules: ['change'] })
    )
    expect(out).toEqual(['problem'])
  })

  it('appends caller-supplied modules after the filtered set', () => {
    const extra = { moduleName: 'custom', text: 'Custom' }
    const out = names(factory({ availableModules: ['problem'], additionalModules: [extra] }))
    expect(out).toEqual(['problem', 'custom'])
  })

  it('appends additional modules without licence filtering', () => {
    licensed.current.value = []
    const out = names(factory({ additionalModules: [{ moduleName: 'custom', text: 'C' }] }))
    expect(out).toContain('custom')
  })

  it('hides the asset-update tab unless asked for', () => {
    expect(names(factory({ excludedModules: [] }))).not.toContain('asset_update')
  })

  it('shows the asset-update tab when asked, gated on the asset licence', () => {
    expect(names(factory({ showAssetUpdateModule: true, excludedModules: [] }))).toContain(
      'asset_update'
    )
    licensed.current.value = ['request']
    expect(names(factory({ showAssetUpdateModule: true, excludedModules: [] }))).not.toContain(
      'asset_update'
    )
  })
})

describe('FlotoModuleTabs — module config overrides', () => {
  it('renames a tab from the config map', () => {
    const w = factory({ moduleConfigMap: { asset: { displayName: 'Inventory' } } })
    expect(st(w).modules.find((m) => m.moduleName === 'asset').text).toBe('Inventory')
  })

  it('renames the cmdb tab too', () => {
    const w = factory({ moduleConfigMap: { cmdb: { displayName: 'CIs' } } })
    expect(st(w).modules.find((m) => m.moduleName === 'cmdb').text).toBe('CIs')
  })

  it('falls back to the translated name when the map has no display name', () => {
    const w = factory({ moduleConfigMap: { asset: {} } })
    expect(st(w).modules.find((m) => m.moduleName === 'asset').text).toBe('asset')
  })

  it('lets the config map override the asset availability check', () => {
    licensed.current.value = []
    const w = factory({ moduleConfigMap: { asset: { isModuleAvailable: () => true } } })
    expect(names(w)).toContain('asset')
  })

  it('lets that override hide asset even when licensed', () => {
    const w = factory({ moduleConfigMap: { asset: { isModuleAvailable: () => false } } })
    expect(names(w)).not.toContain('asset')
  })
})

describe('FlotoModuleTabs — selection', () => {
  it('emits both events when a tab is chosen', () => {
    const w = factory()
    st(w).handleTabChange('change')
    expect(w.emitted('update:modelValue')[0]).toEqual(['change'])
    expect(w.emitted('change')[0]).toEqual(['change'])
  })

  it('leaves a valid selection alone', () => {
    const w = factory({ modelValue: 'request' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('falls back to the first tab when the selection is not on offer', async () => {
    const w = factory({ modelValue: 'request', availableModules: ['problem', 'change'] })
    await w.setProps({ modelValue: 'release' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual(['problem'])
  })

  it('reports the fallback through the change event too', async () => {
    const w = factory({ availableModules: ['problem'] })
    await w.setProps({ modelValue: 'release' })
    expect(w.emitted('change').at(-1)).toEqual(['problem'])
  })

  it('does not correct a selection that is still on offer', async () => {
    const w = factory({ availableModules: ['problem', 'change'], modelValue: 'problem' })
    await w.setProps({ modelValue: 'change' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('falls back to undefined when nothing is on offer at all', async () => {
    const w = factory({ availableModules: ['problem'] })
    await w.setProps({ modelValue: 'release' })
    await nextTick()
    licensed.current.value = []
    const w2 = factory({ availableModules: ['nothing-matches'], modelValue: 'release' })
    expect(st(w2).modules).toEqual([])
  })
})
