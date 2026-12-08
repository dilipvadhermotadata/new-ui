import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getDiscoveryProgressHistoryApi } from '@/modules/asset-management/api/discovery-progress-api'
import { mount } from '@vue/test-utils'

// tc() mirrors vue-i18n's real behaviour: a non-string key throws
// "Invalid arguments". This is the exact crash the AWS history table hit when
// a row's awsServiceType was undefined (Issue 1). With this mock, the
// regression tests below would FAIL on the pre-fix template (unguarded
// `tc(progress.awsServiceType)`) and PASS on the guarded version.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, opts) => (opts && opts.value !== undefined ? `${key}:${opts.value}` : key),
    tc: (key) => {
      if (typeof key !== 'string') throw new Error('Invalid arguments')
      return key
    },
    __tc: (key) => (typeof key === 'string' ? key : ''),
  }),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/modules/asset-management/api/discovery-progress-api', () => ({
  getDiscoveryProgressHistoryApi: vi.fn(() => Promise.resolve({ list: [], totalCount: 0 })),
}))

import ProgressHistory from '../progress-history.vue'

const refreshListSpy = vi.fn()

// Local stub that actually invokes the table's per-column named slots and the
// add-controls (search) slot — the global FlotoCrudContainer stub renders none
// of these, so the fixed slot code would never execute under it.
function makeCrudStub(rows = {}) {
  const {
    aws = { awsServiceType: undefined },
    name = { name: undefined },
    azure = { azureServiceType: undefined },
  } = rows
  return {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'columns'],
    setup() {
      return { refreshList: refreshListSpy, awsRow: aws, nameRow: name, azureRow: azure }
    },
    template: `
      <div class="stub-FlotoCrudContainer">
        <slot name="add-controls" :refreshList="refreshList" />
        <span class="aws-cell"><slot name="awsServiceType" :item="awsRow" /></span>
        <span class="name-cell"><slot name="name" :item="nameRow" /></span>
        <span class="azure-cell"><slot name="azureServiceType" :item="azureRow" /></span>
      </div>`,
  }
}

function mountWith(item = {}, crudRows = {}) {
  return mount(ProgressHistory, {
    props: {
      item: { id: 1, networkScanType: 'cloud_network', cloudType: 'aws', ...item },
      assetCiTitle: 'Asset',
    },
    global: {
      stubs: {
        FlotoCrudContainer: makeCrudStub(crudRows),
        CountBoxNode: true,
        BoxNode: true,
      },
    },
  })
}

describe('ProgressHistory — Discovery History', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('Issue 1: i18n crash on undefined service type (regression)', () => {
    it('does not throw "Invalid arguments" when an AWS row has undefined awsServiceType', () => {
      expect(() => mountWith()).not.toThrow()
    })

    it('renders an empty AWS cell (no error text) for undefined awsServiceType', () => {
      const wrapper = mountWith()
      expect(wrapper.find('.aws-cell').text()).toBe('')
      expect(wrapper.html()).not.toContain('Invalid arguments')
    })

    it('renders empty cells for undefined name and azureServiceType', () => {
      const wrapper = mountWith()
      expect(wrapper.find('.name-cell').text()).toBe('')
      expect(wrapper.find('.azure-cell').text()).toBe('')
    })

    it('still translates a present awsServiceType value', () => {
      const wrapper = mountWith({}, { aws: { awsServiceType: 'aws_ec2' } })
      expect(wrapper.find('.aws-cell').text()).toBe('aws_ec2')
    })

    it('still translates a present name value', () => {
      const wrapper = mountWith({}, { name: { name: 'host-1' } })
      expect(wrapper.find('.name-cell').text()).toBe('host-1')
    })

    it('maps azure SQL variants to azure_database and passes other types through', () => {
      const sql = mountWith(
        { cloudType: 'azure' },
        { azure: { azureServiceType: 'azure_sql_database' } }
      )
      expect(sql.find('.azure-cell').text()).toBe('azure_database')

      const other = mountWith({ cloudType: 'azure' }, { azure: { azureServiceType: 'azure_vm' } })
      expect(other.find('.azure-cell').text()).toBe('azure_vm')
    })
  })

  describe('Issue 2: search triggers list refresh via @enterKey', () => {
    it('calls refreshList when the search input emits enterKey', () => {
      const wrapper = mountWith()
      const input = wrapper.findComponent({ name: 'MInput' })
      expect(input.exists()).toBe(true)
      input.vm.$emit('enterKey')
      expect(refreshListSpy).toHaveBeenCalledTimes(1)
    })

    it('does NOT refresh on the old, non-existent "update" event', () => {
      const wrapper = mountWith()
      const input = wrapper.findComponent({ name: 'MInput' })
      input.vm.$emit('update')
      expect(refreshListSpy).not.toHaveBeenCalled()
    })
  })
})

describe('ProgressHistory — row slots and fetch', () => {
  const RichCrudStub = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'columns'],
    setup() {
      return {
        refreshList: refreshListSpy,
        rows: {
          pingOk: { ping: true, discovered: false },
          pingBad: { ping: false, discovered: true },
          errors: { errorLog: ['boom', 'bang'] },
          azureDb: { azureServiceType: 'azure_sql_database' },
          azureOther: { azureServiceType: 'azure_vm' },
          azureNone: {},
        },
      }
    },
    template: `
      <div>
        <slot name="add-controls" :refreshList="refreshList" />
        <span class="ping-ok"><slot name="ping" :item="rows.pingOk" /></span>
        <span class="ping-bad"><slot name="ping" :item="rows.pingBad" /></span>
        <span class="disc-ok"><slot name="discovered" :item="rows.pingBad" /></span>
        <span class="disc-bad"><slot name="discovered" :item="rows.pingOk" /></span>
        <span class="errors"><slot name="errorLog" :item="rows.errors" /></span>
        <span class="az-db"><slot name="azureServiceType" :item="rows.azureDb" /></span>
        <span class="az-other"><slot name="azureServiceType" :item="rows.azureOther" /></span>
        <span class="az-none"><slot name="azureServiceType" :item="rows.azureNone" /></span>
      </div>`,
  }

  const mountRich = (item = {}) =>
    mount(ProgressHistory, {
      props: { item: { id: 5, networkScanType: 'network', ...item }, assetCiTitle: 'Asset' },
      global: {
        stubs: {
          FlotoCrudContainer: RichCrudStub,
          CountBoxNode: true,
          BoxNode: true,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders check/times icons for ping and discovered columns', () => {
    const wrapper = mountRich()
    const names = (cls) => wrapper.findAll(`.${cls} [name]`).map((i) => i.attributes('name'))
    expect(names('ping-ok')).toEqual(['check'])
    expect(names('ping-bad')).toEqual(['times'])
    expect(names('disc-ok')).toEqual(['check'])
    expect(names('disc-bad')).toEqual(['times'])
  })

  it('numbers every error log entry', () => {
    const wrapper = mountRich()
    expect(wrapper.find('.errors').text()).toContain('1. boom')
    expect(wrapper.find('.errors').text()).toContain('2. bang')
  })

  it('maps azure database types to the generic label and guards undefined', () => {
    const wrapper = mountRich()
    expect(wrapper.find('.az-db').text()).toBe('azure_database')
    expect(wrapper.find('.az-other').text()).toBe('azure_vm')
    expect(wrapper.find('.az-none').text()).toBe('')
  })

  it('search input binds the term and enter refreshes the list', async () => {
    const wrapper = mountRich()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', '10.0')
    input.vm.$emit('enterKey')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.searchTerm).toBe('10.0')
    expect(refreshListSpy).toHaveBeenCalled()
  })

  it('fetch uses ipAddress filter for regular networks', async () => {
    const wrapper = mountRich()
    wrapper.vm.$.setupState.searchTerm = '10.0'
    await wrapper.vm.$.setupState.getDiscoveryProgressHistory(10, 0)
    expect(getDiscoveryProgressHistoryApi).toHaveBeenCalledWith(5, { ipAddress: '10.0' }, 10, 0)
  })

  it('fetch uses cloudAssetName filter for cloud networks', async () => {
    const wrapper = mountRich({ networkScanType: 'cloud_network', cloudType: 'aws' })
    wrapper.vm.$.setupState.searchTerm = 'vm1'
    await wrapper.vm.$.setupState.getDiscoveryProgressHistory(10, 0)
    expect(getDiscoveryProgressHistoryApi).toHaveBeenCalledWith(5, { cloudAssetName: 'vm1' }, 10, 0)
  })

  it('fetch resolves undefined without an item id', async () => {
    const wrapper = mountRich()
    await wrapper.setProps({ item: { networkScanType: 'network' } })
    await expect(
      wrapper.vm.$.setupState.getDiscoveryProgressHistory(10, 0)
    ).resolves.toBeUndefined()
    expect(getDiscoveryProgressHistoryApi).not.toHaveBeenCalled()
  })

  it('selecting a node refreshes the list and shapes the qualification', async () => {
    const wrapper = mountRich()
    const state = wrapper.vm.$.setupState
    state.listRef = { refresh: vi.fn() }
    state.handleSelect({ type: 'assetsCount', status: true })
    expect(state.listRef.refresh).toHaveBeenCalled()
    expect(state.getQualifications()).toEqual({ discovered: true })
    state.handleSelect({ type: 'assetsCount', status: undefined })
    expect(state.getQualifications()).toEqual({})
    state.handleSelect({ type: 'pingableAssetsCount', status: false })
    expect(state.getQualifications()).toEqual({ ping: false })
    state.handleSelect({ type: 'other' })
    expect(state.getQualifications()).toEqual({})
  })
})
