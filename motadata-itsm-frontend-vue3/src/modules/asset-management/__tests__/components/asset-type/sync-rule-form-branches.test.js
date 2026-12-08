import { describe, it, expect, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}(${p.value})` : k), tc: (k) => `tc:${k}` }),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))
vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: { name: 'QualificationList', template: '<i />' },
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'hw-system-name' },
}))
vi.mock('../../../components/asset-type/sync-rule-action-input-list.vue', () => ({
  default: { name: 'SyncRuleActionInputList', template: '<i />' },
}))

import SyncRuleForm from '../../../components/asset-type/sync-rule-form.vue'

const pass = { template: '<div><slot /></div>' }
const stubs = {
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form><slot /><slot name="submit" /></form>',
  },
  FlotoFixedView: pass,
  FlotoScrollView: pass,
  FlotoPageHeader: {
    name: 'FlotoPageHeader',
    props: ['title', 'backLink'],
    template: '<div><slot name="after-title" /></div>',
  },
  MRow: pass,
  MCol: pass,
  MButton: { name: 'MButton', props: ['loading'], template: '<button><slot /></button>' },
  FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
  MSwitch: {
    name: 'MSwitch',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<i />',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['id', 'label', 'rules', 'modelValue'],
    template: '<div><slot /></div>',
  },
  FlotoCITypePicker: { name: 'FlotoCITypePicker', props: ['modelValue'], template: '<i />' },
  FlotoAssetTypePicker: {
    name: 'FlotoAssetTypePicker',
    props: ['modelValue', 'availableAssetType'],
    template: '<i />',
  },
  QualificationList: {
    name: 'QualificationList',
    props: ['modelValue', 'moduleName', 'operators', 'qualificationOptions'],
    template: '<i />',
  },
  SyncRuleActionInputList: {
    name: 'SyncRuleActionInputList',
    props: ['modelValue', 'max', 'moduleName', 'qualificationOptions'],
    template: '<i />',
  },
}

const backRoute = { name: 'back' }
const mountForm = (defaultValue = {}, props = {}) =>
  shallowMount(SyncRuleForm, {
    props: {
      defaultValue: {
        name: 'R',
        qualifications: { groups: [], operators: ['and'] },
        ...defaultValue,
      },
      supportData: { qualifications: [{ key: 'q' }] },
      backRoute,
      moduleName: 'asset',
      ...props,
    },
    global: { stubs },
  })
const byLabel = (w, label) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

describe('sync-rule-form', () => {
  describe('header', () => {
    it.each([
      [{}, 'value_sync_rule(create)', 'create'],
      [{ id: 5 }, 'value_sync_rule(edit)', 'update'],
    ])('%j', (dv, title, button) => {
      const w = mountForm(dv)
      expect(w.findComponent({ name: 'FlotoPageHeader' }).props('title')).toBe(title)
      expect(w.find('button').text()).toBe(button)
    })

    it('back link and cancel use the supplied route', () => {
      const w = mountForm()
      expect(w.findComponent({ name: 'FlotoPageHeader' }).props('backLink')).toEqual(backRoute)
      expect(w.findComponent({ name: 'FlotoLink' }).props('to')).toEqual(backRoute)
    })

    it.each([true, false])('button loading follows processing=%s', (processing) => {
      expect(
        mountForm({}, { processing }).findComponent({ name: 'MButton' }).props('loading')
      ).toBe(processing)
    })
  })

  describe('labels depend on module', () => {
    it.each([
      ['asset', 'tc:enable_ci_creation_on_asset_creation', 'tc:enable_asset_to_ci_field_mapping'],
      ['cmdb', 'tc:enable_asset_creation_on_ci_creation', 'tc:enable_ci_to_asset_field_mapping'],
    ])('%s', (moduleName, creation, mapping) => {
      const w = mountForm({}, { moduleName })
      expect(byLabel(w, creation)).toBeDefined()
      expect(byLabel(w, mapping)).toBeDefined()
    })
  })

  describe('creation condition section', () => {
    it('is hidden until creation is switched on', async () => {
      const w = mountForm({ shouldPerformAssetCiCreation: false })
      expect(w.findComponent({ name: 'QualificationList' }).exists()).toBe(false)
      w.findAllComponents({ name: 'MSwitch' })[0].vm.$emit('update:modelValue', true)
      await flushPromises()
      expect(w.findComponent({ name: 'QualificationList' }).exists()).toBe(true)
    })

    it('qualification list gets module, operators and the supported qualifications', () => {
      const w = mountForm({ shouldPerformAssetCiCreation: true })
      const q = w.findComponent({ name: 'QualificationList' })
      expect(q.props('moduleName')).toBe('asset')
      expect(q.props('operators')).toEqual(['and'])
      expect(q.props('qualificationOptions')).toEqual([{ key: 'q' }])
    })

    it('falls back to no qualification options', () => {
      const w = mountForm({ shouldPerformAssetCiCreation: true }, { supportData: {} })
      expect(w.findComponent({ name: 'QualificationList' }).props('qualificationOptions')).toEqual(
        []
      )
    })

    it('asset module picks a CI type', () => {
      const w = mountForm(
        { shouldPerformAssetCiCreation: true, assetCiTypeId: 4 },
        { moduleName: 'asset' }
      )
      expect(w.findComponent({ name: 'FlotoCITypePicker' }).props('modelValue')).toBe(4)
      expect(w.findComponent({ name: 'FlotoAssetTypePicker' }).exists()).toBe(false)
      expect(byLabel(w, 'tc:ci_type').props('rules')).toBe('required|nonzero')
    })

    it('cmdb module picks a hardware asset type', () => {
      const w = mountForm(
        { shouldPerformAssetCiCreation: true, assetCiTypeId: 4 },
        { moduleName: 'cmdb' }
      )
      const p = w.findComponent({ name: 'FlotoAssetTypePicker' })
      expect(p.props('modelValue')).toBe(4)
      expect(p.props('availableAssetType')).toBe('hw-system-name')
      expect(w.findComponent({ name: 'FlotoCITypePicker' }).exists()).toBe(false)
      expect(byLabel(w, 'tc:asset_type').props('rules')).toBe('required|nonzero')
    })

    it('an unknown module shows neither picker', () => {
      const w = mountForm({ shouldPerformAssetCiCreation: true }, { moduleName: 'other' })
      expect(w.findComponent({ name: 'FlotoCITypePicker' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'FlotoAssetTypePicker' }).exists()).toBe(false)
    })
  })

  describe('field mapping section', () => {
    it('is shown only when mapping is enabled', async () => {
      const w = mountForm({ shouldPerformAssetCiFieldMapping: false })
      expect(w.findComponent({ name: 'SyncRuleActionInputList' }).exists()).toBe(false)
      w.findAllComponents({ name: 'MSwitch' })[1].vm.$emit('update:modelValue', true)
      await flushPromises()
      const list = w.findComponent({ name: 'SyncRuleActionInputList' })
      expect(list.props('max')).toBe(5)
      expect(list.props('moduleName')).toBe('asset')
      expect(list.props('qualificationOptions')).toEqual([{ key: 'q' }])
    })

    it('passes the existing actions through', () => {
      const actions = [{ a: 1 }]
      const w = mountForm({ shouldPerformAssetCiFieldMapping: true, syncRuleActions: actions })
      expect(w.findComponent({ name: 'SyncRuleActionInputList' }).props('modelValue')).toEqual(
        actions
      )
    })
  })

  describe('submit', () => {
    it('emits the edited rule', async () => {
      const w = mountForm({ id: 2 })
      w.findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('id') === 'syncRule-name-input')
        .vm.$emit('update:modelValue', 'Renamed')
      await flushPromises()
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(w.emitted('submit')[0][0]).toMatchObject({ id: 2, name: 'Renamed' })
    })

    it('validates name and description', () => {
      const w = mountForm()
      const rules = (id) =>
        w
          .findAllComponents({ name: 'FlotoFormItem' })
          .find((c) => c.props('id') === id)
          .props('rules')
      expect(rules('syncRule-name-input')).toBe('required|short_text')
      expect(rules('description-input')).toBe('description')
    })

    it('does not mutate the default value prop', async () => {
      const defaultValue = { name: 'R', qualifications: { operators: [] } }
      const w = shallowMount(SyncRuleForm, {
        props: { defaultValue, supportData: {}, backRoute, moduleName: 'asset' },
        global: { stubs },
      })
      w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 'X')
      await flushPromises()
      expect(defaultValue.name).toBe('R')
    })
  })
})
