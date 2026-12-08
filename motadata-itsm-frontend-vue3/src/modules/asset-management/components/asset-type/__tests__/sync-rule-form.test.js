import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))

vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: { name: 'QualificationList', template: '<div />' },
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'hw' },
}))

vi.mock('../sync-rule-action-input-list.vue', () => ({
  default: { name: 'SyncRuleActionInputList', template: '<div />' },
}))

import SyncRuleForm from '../sync-rule-form.vue'

const baseProps = (override = {}) => ({
  defaultValue: {
    name: 'rule',
    qualifications: { groups: [], operators: [] },
    syncRuleActions: [],
  },
  supportData: { qualifications: [{ id: 1 }] },
  backRoute: { name: 'back' },
  moduleName: 'asset',
  ...override,
})

describe('SyncRuleForm', () => {
  it('mounts', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('syncRule starts from defaultValue', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps() })
    expect(w.vm.$.setupState.syncRule.name).toBe('rule')
  })

  it('qualificationOptions returns supportData qualifications', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps() })
    expect(w.vm.$.setupState.qualificationOptions).toEqual([{ id: 1 }])
  })

  it('qualificationOptions defaults to empty when missing', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps({ supportData: {} }) })
    expect(w.vm.$.setupState.qualificationOptions).toEqual([])
  })

  it('actionOptions returns []', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps() })
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  it('handleSubmit emits submit with syncRule', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps() })
    w.vm.$.setupState.handleSubmit()
    expect(w.emitted('submit')).toBeTruthy()
    expect(w.emitted('submit')[0][0].name).toBe('rule')
  })

  it('resetFormData resets qualifications and emits type-change', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps() })
    w.vm.$.setupState.resetFormData()
    expect(w.vm.$.setupState.syncRule.qualifications).toEqual({ groups: [], operators: [] })
    expect(w.emitted('type-change')[0][0]).toBe('asset')
  })

  it('handleChange merges into syncRule', () => {
    const w = shallowMount(SyncRuleForm, { props: baseProps() })
    w.vm.$.setupState.handleChange({ name: 'new' })
    expect(w.vm.$.setupState.syncRule.name).toBe('new')
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        'src/modules/asset-management/components/asset-type/sync-rule-form.vue'
      ),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})
