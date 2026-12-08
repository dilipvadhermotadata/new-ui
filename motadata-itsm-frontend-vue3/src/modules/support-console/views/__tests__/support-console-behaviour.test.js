import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive, ref, defineComponent, h } from 'vue'

const { ctl } = vi.hoisted(() => ({ ctl: { route: null, license: null } }))

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ctl.route,
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/license/helpers', () => ({ useLicenseComputed: () => ctl.license }))

const panes = [
  ['product-license-uploader', 'ProductLicenseUploader'],
  ['data-indexing-list', 'DataIndexing'],
  ['language-preference-list', 'LanguagePreference'],
  ['database-backup-list', 'DatabaseBackup'],
  ['data-archiving-list', 'DataArchiving'],
  ['log-download-config', 'LogDownloadConfig'],
  ['log-download-file', 'LogDownloadFile'],
  ['network-troubleshooting', 'NetworkTrobouleshooting'],
  ['application-stability-monitoring', 'ApplicationStabilityMonitoring'],
]
import { mountWithPlugins } from '@/tests/helpers/mount-helper'

let SupportConsole
beforeEach(async () => {
  vi.resetModules()
  for (const [file, name] of panes) {
    vi.doMock(`../../components/${file}.vue`, () => ({
      default: defineComponent({ name, render: () => h('div', { class: `pane-${name}` }) }),
    }))
  }
  SupportConsole = (await import('../support-console.vue')).default
  ctl.route = reactive({ query: {} })
  ctl.license = {
    license: { defaultTenant: true },
    isSaasApplication: ref(false),
    availableModules: ref(['request']),
  }
})

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const stubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  AdminPage: { template: '<div><slot /></div>' },
  MTab: { template: '<div><slot /></div>' },
  MTabPane: { props: ['tab'], template: '<section :data-tab="tab"><slot /></section>' },
  FlotoScrollView: { template: '<div><slot /></div>' },
}
const mountIt = () => {
  const w = mountWithPlugins(SupportConsole, { global: { stubs } })
  wrappers.push(w)
  return w
}
const tabs = (w) => w.findAll('section').map((s) => s.attributes('data-tab'))

describe('SupportConsole view behaviour', () => {
  it('lists every tab for an on-prem default tenant with a request license', () => {
    expect(tabs(mountIt())).toEqual([
      'data_indexing',
      'language_preference',
      'database_backup',
      'data_archiving',
      'product_license',
      'log_config',
      'log_download',
      'network_diagnosis',
      'application_stability_monitoring',
    ])
  })

  it('hides on-prem only tabs for a SaaS application', () => {
    ctl.license.isSaasApplication.value = true
    expect(tabs(mountIt())).toEqual([
      'data_indexing',
      'language_preference',
      'data_archiving',
      'network_diagnosis',
    ])
  })

  it('hides the product license tab for a non-default tenant', () => {
    ctl.license.license.defaultTenant = false
    expect(tabs(mountIt())).not.toContain('product_license')
  })

  it.each(['asset', 'problem', 'change', 'release', 'project', 'request'])(
    'shows data archiving when %s is licensed',
    (m) => {
      ctl.license.availableModules.value = [m]
      expect(tabs(mountIt())).toContain('data_archiving')
    }
  )

  it('hides data archiving when no archivable module is licensed', () => {
    ctl.license.availableModules.value = ['sla']
    expect(tabs(mountIt())).not.toContain('data_archiving')
  })

  it('renders only the data indexing pane initially', () => {
    const w = mountIt()
    expect(w.find('.pane-DataIndexing').exists()).toBe(true)
    expect(w.findAll('[class^="pane-"]')).toHaveLength(1)
  })

  it.each([
    ['languagepreference', 'LanguagePreference'],
    ['databasebackup', 'DatabaseBackup'],
    ['dataarchiving', 'DataArchiving'],
    ['productlicense', 'ProductLicenseUploader'],
    ['logdownload_config', 'LogDownloadConfig'],
    ['logdownload', 'LogDownloadFile'],
    ['network-troubleshooting', 'NetworkTrobouleshooting'],
    ['application-stability-monitoring', 'ApplicationStabilityMonitoring'],
  ])('opens the %s tab straight from ?tab=', (tab, pane) => {
    ctl.route.query.tab = tab
    const w = mountIt()
    expect(w.find(`.pane-${pane}`).exists()).toBe(true)
    expect(w.find('.pane-DataIndexing').exists()).toBe(false)
  })

  it('follows later changes to the tab query param but ignores clearing it', async () => {
    const w = mountIt()
    ctl.route.query.tab = 'logdownload'
    await w.vm.$nextTick()
    expect(w.find('.pane-LogDownloadFile').exists()).toBe(true)
    ctl.route.query.tab = undefined
    await w.vm.$nextTick()
    expect(w.find('.pane-LogDownloadFile').exists()).toBe(true)
  })

  it('re-keys the database backup list each time its tab is entered', async () => {
    const w = mountIt()
    w.vm.$.setupState.currentTab = 'databasebackup'
    await w.vm.$nextTick()
    const first = w.vm.$.setupState.dbBackupKey
    w.vm.$.setupState.currentTab = 'dataindexing'
    await w.vm.$nextTick()
    w.vm.$.setupState.currentTab = 'databasebackup'
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.dbBackupKey).toBe(first + 1)
  })
})
