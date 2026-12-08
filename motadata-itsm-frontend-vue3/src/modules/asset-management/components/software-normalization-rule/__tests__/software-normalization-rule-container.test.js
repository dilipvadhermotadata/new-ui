import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { SOFTWARE_NORMALIZATION: 'software_normalization' },
}))

vi.mock('@/filters/datetime', () => ({ default: (x) => `dt:${x}` }))
vi.mock('@/filters/timeago', () => ({ default: (x) => `ta:${x}` }))

vi.mock('../software-normalization-rule-form.vue', () => ({
  default: { name: 'SoftwareNormalizationRuleForm', template: '<div />' },
}))
vi.mock('../normalization-schedule.vue', () => ({
  default: { name: 'NormalizationScheduleDrawer', template: '<div />' },
}))
vi.mock('../run-now-btn.vue', () => ({
  default: { name: 'RunNowBtn', template: '<div />' },
}))

const getSoftwareNormalizationRulesApi = vi.fn(() => Promise.resolve([]))
const deleteSoftwareNormalizationRuleApi = vi.fn(() => Promise.resolve())
const updateSoftwareNormalizationRuleApi = vi.fn(() => Promise.resolve())
const createSoftwareNormalizationRuleApi = vi.fn(() => Promise.resolve())
const runNowApi = vi.fn(() => Promise.resolve())
const bulkUpdateSoftwareNormalizationRuleApi = vi.fn(() => Promise.resolve())
const getScheduleApi = vi.fn(() => Promise.resolve({ jobStatus: 'idle' }))

vi.mock('../../../api/software-normalization-rule-api', () => ({
  getSoftwareNormalizationRulesApi: (...a) => getSoftwareNormalizationRulesApi(...a),
  deleteSoftwareNormalizationRuleApi: (...a) => deleteSoftwareNormalizationRuleApi(...a),
  updateSoftwareNormalizationRuleApi: (...a) => updateSoftwareNormalizationRuleApi(...a),
  createSoftwareNormalizationRuleApi: (...a) => createSoftwareNormalizationRuleApi(...a),
  runNowApi: (...a) => runNowApi(...a),
  bulkUpdateSoftwareNormalizationRuleApi: (...a) => bulkUpdateSoftwareNormalizationRuleApi(...a),
  getScheduleApi: (...a) => getScheduleApi(...a),
}))

import SoftwareNormalizationRuleContainer from '../software-normalization-rule-container.vue'

describe('SoftwareNormalizationRuleContainer', () => {
  it('mounts and fetches schedule', async () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    await flushPromises()
    expect(getScheduleApi).toHaveBeenCalled()
    expect(w.vm.$.setupState.schedule.jobStatus).toBe('idle')
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('actions')
  })

  it('applyCriteria updates and refreshes', () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    const refresh = vi.fn()
    w.vm.$.setupState.applyCriteria({ quals: [{ a: 1 }] }, refresh)
    expect(refresh).toHaveBeenCalled()
    expect(w.vm.$.setupState.searchCriterias).toEqual({ quals: [{ a: 1 }] })
  })

  it('getSoftwareNormalizationRules calls api', async () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    await w.vm.$.setupState.getSoftwareNormalizationRules(10, 0)
    expect(getSoftwareNormalizationRulesApi).toHaveBeenCalled()
  })

  it('deleteSoftwareNormalizationRule calls api', async () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    await w.vm.$.setupState.deleteSoftwareNormalizationRule({ id: 9 })
    expect(deleteSoftwareNormalizationRuleApi).toHaveBeenCalledWith(9)
  })

  it('updateSoftwareNormalizationRule calls api', async () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    await w.vm.$.setupState.updateSoftwareNormalizationRule({ id: 1 })
    expect(updateSoftwareNormalizationRuleApi).toHaveBeenCalled()
  })

  it('addSoftwareNormalizationRule calls api', async () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    await w.vm.$.setupState.addSoftwareNormalizationRule({ name: 'x' })
    expect(createSoftwareNormalizationRuleApi).toHaveBeenCalled()
  })

  it('handleRunNow calls runNowApi', async () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    await w.vm.$.setupState.handleRunNow()
    expect(runNowApi).toHaveBeenCalled()
  })

  it('bulkUpdateSoftwareNormalizationRule calls api', async () => {
    const w = shallowMount(SoftwareNormalizationRuleContainer)
    await w.vm.$.setupState.bulkUpdateSoftwareNormalizationRule([{ id: 1 }])
    expect(bulkUpdateSoftwareNormalizationRuleApi).toHaveBeenCalled()
  })

  it('renders all slot templates', () => {
    const slotProps = {
      create: vi.fn(),
      refreshList: vi.fn(),
      item: {
        id: 5,
        name: 'r',
        enabled: true,
        canEdit: true,
        canDelete: true,
        ruleType: 'field_assignment',
        description: 'd',
        createdAt: 0,
      },
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      update: vi.fn(),
      processing: false,
      index: 0,
      resetForm: vi.fn(),
    }
    const stubs = {
      FlotoCrudContainer: {
        template: `
          <div>
            <slot name="add-controls" v-bind="slotProps" />
            <slot name="form-header" v-bind="slotProps" />
            <slot name="form-items" v-bind="slotProps" />
            <slot name="form-actions" v-bind="slotProps" />
            <slot name="name" v-bind="slotProps" />
            <slot name="enabled" v-bind="slotProps" />
            <slot name="ruleType" v-bind="slotProps" />
            <slot name="createdAt" v-bind="slotProps" />
            <slot name="actions" v-bind="slotProps" />
          </div>
        `,
        setup() {
          return { slotProps }
        },
      },
    }
    const w = mount(SoftwareNormalizationRuleContainer, { global: { stubs } })
    expect(w.html()).toBeTruthy()
  })
})
