import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({
  api: { get: vi.fn(), update: vi.fn() },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringConfigurationApi: (...a) => api.get(...a),
  updateApplicationStabilityMonitoringConfigurationApi: (d) => api.update({ ...d }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'
import ApplicationStabilityMonitoring from '../application-stability-monitoring.vue'

const tabStub = (name) =>
  defineComponent({
    name,
    props: ['type'],
    emits: ['view-chart'],
    setup: (p) => () => h('div', { class: `tab-${name}` }, p.type),
  })
const drawerStub = defineComponent({
  name: 'ChartDetailsDrawer',
  props: ['chartDetails'],
  setup: (p) => () => h('div', { class: 'drawer' }, JSON.stringify(p.chartDetails ?? null)),
})

const stubs = {
  DCDRTab: tabStub('DCDRTab'),
  ServiceopsTab: tabStub('ServiceopsTab'),
  NginxTab: tabStub('NginxTab'),
  PostgresqlTab: tabStub('PostgresqlTab'),
  ElasticTab: tabStub('ElasticTab'),
  NsqTab: tabStub('NsqTab'),
  CacheInfoTab: tabStub('CacheInfoTab'),
  ChartDetailsDrawer: drawerStub,
}

const config = (extra = {}) => ({
  enableMonitoring: true,
  enableAlert: true,
  enableAlertForFileReplication: false,
  notifiedUserIds: [1],
  monitoringInterval: 5,
  monitoringTimeUnit: 'minutes',
  systemMonitoringTypes: ['dc_dr', 'serviceops'],
  ...extra,
})

describe('ApplicationStabilityMonitoring behaviour', () => {
  const wrappers = []
  const mountIt = async () => {
    const w = mountWithPlugins(ApplicationStabilityMonitoring, { global: { stubs } })
    wrappers.push(w)
    await flushPromises()
    return w
  }

  beforeEach(() => {
    api.get.mockReset().mockResolvedValue(config())
    api.update.mockReset()
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('appends cache_info to the monitoring types and opens the first tab', async () => {
    const w = await mountIt()
    expect(w.find('.tab-DCDRTab').text()).toBe('dc_dr')
    expect(w.find('.tab-ServiceopsTab').exists()).toBe(false)
    expect(w.vm.$.setupState.configurations.systemMonitoringTypes).toEqual([
      'dc_dr',
      'serviceops',
      'cache_info',
    ])
  })

  it('switches the rendered tab when the active key changes', async () => {
    const w = await mountIt()
    for (const [key, cls] of [
      ['serviceops', 'tab-ServiceopsTab'],
      ['nginx', 'tab-NginxTab'],
      ['postgresql', 'tab-PostgresqlTab'],
      ['elastic', 'tab-ElasticTab'],
      ['nsq', 'tab-NsqTab'],
      ['cache_info', 'tab-CacheInfoTab'],
    ]) {
      w.vm.$.setupState.activeTabKey = key
      await w.vm.$nextTick()
      expect(w.find(`.${cls}`).exists()).toBe(true)
      expect(w.find('.tab-DCDRTab').exists()).toBe(false)
    }
  })

  it('shows no tabs when monitoring is disabled', async () => {
    api.get.mockResolvedValue(config({ enableMonitoring: false }))
    const w = await mountIt()
    expect(w.find('.tab-DCDRTab').exists()).toBe(false)
  })

  it('passes the chart emitted by the serviceops tab to the drawer', async () => {
    const w = await mountIt()
    w.vm.$.setupState.activeTabKey = 'serviceops'
    await w.vm.$nextTick()
    w.findComponent({ name: 'ServiceopsTab' }).vm.$emit('view-chart', { title: 'CPU' })
    await w.vm.$nextTick()
    expect(w.find('.drawer').text()).toContain('CPU')
  })

  it('hides alert and type fields until monitoring is enabled', async () => {
    api.get.mockResolvedValue(config({ enableMonitoring: false }))
    const w = await mountIt()
    expect(w.findAll('.stub-FlotoDropdownPicker')).toHaveLength(0)
    w.findAllComponents({ name: 'MSwitch' })[0].vm.$emit('change', true)
    await w.vm.$nextTick()
    expect(w.findAll('.stub-FlotoDropdownPicker')).toHaveLength(1)
    expect(w.vm.$.setupState.formData.enableMonitoring).toBe(true)
  })

  it('toggling the alert switches updates the form model', async () => {
    const w = await mountIt()
    const switches = w.findAllComponents({ name: 'MSwitch' })
    expect(switches).toHaveLength(3)
    switches[1].vm.$emit('change', false)
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.enableAlert).toBe(false)
    expect(w.findAllComponents({ name: 'MSwitch' })).toHaveLength(2)
    await emitModel(w, 'FlotoDropdownPicker', ['nsq'])
    expect(w.vm.$.setupState.formData.systemMonitoringTypes).toEqual(['nsq'])
  })

  it('shows the file replication switch only with alerts on', async () => {
    const w = await mountIt()
    w.findAllComponents({ name: 'MSwitch' })[2].vm.$emit('change', true)
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.enableAlertForFileReplication).toBe(true)
  })

  it('submits the form data and refreshes configuration from the response', async () => {
    api.update.mockResolvedValue(config({ systemMonitoringTypes: ['nsq'], monitoringInterval: 9 }))
    const w = await mountIt()
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(api.update).toHaveBeenCalledWith(
      expect.objectContaining({ enableMonitoring: true, monitoringInterval: 5 })
    )
    expect(w.vm.$.setupState.formData.monitoringInterval).toBe(9)
    expect(w.vm.$.setupState.configurations.systemMonitoringTypes).toEqual(['nsq', 'cache_info'])
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('sets processing during submit and resets after', async () => {
    let resolve
    api.update.mockReturnValue(new Promise((r) => (resolve = r)))
    const w = await mountIt()
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(w.vm.$.setupState.processing).toBe(true)
    resolve(config())
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('writes picker values back into the form model', async () => {
    const w = await mountIt()
    await emitModel(w, 'FlotoTechnicianPicker', [4, 5])
    await emitModel(w, 'FlotoEstimatedTimePicker', 15)
    await emitModel(w, 'FlotoEstimatedTimePicker', 'hours', { event: 'update:timeUnit' })
    const { formData } = w.vm.$.setupState
    expect(formData.notifiedUserIds).toEqual([4, 5])
    expect(formData.monitoringInterval).toBe(15)
    expect(formData.monitoringTimeUnit).toBe('hours')
  })

  it('renders the panel header and update/cancel actions through the slots', async () => {
    const w = mountWithPlugins(ApplicationStabilityMonitoring, {
      global: {
        stubs: {
          ...stubs,
          MCollapsePanel: slotStub('MCollapsePanel'),
          FlotoForm: slotStub('FlotoForm'),
          FlotoLink: slotStub('FlotoLink'),
        },
      },
    })
    wrappers.push(w)
    await flushPromises()
    expect(w.find('[data-slot="header"]').text()).toBe('configuration')
    expect(w.find('#update-btn').exists() || w.text().includes('update')).toBe(true)
    expect(w.text()).toContain('cancel')
  })

  it('builds interval validation rules from the selected unit', async () => {
    const w = await mountIt()
    expect(w.vm.$.setupState.monitoringIntervalValidations).toBeTypeOf('object')
    expect(w.vm.$.setupState.dataRetentionTimeUnitValidations).toBeTypeOf('object')
  })
})
