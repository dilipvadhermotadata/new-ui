/**
 * Integration test — list.vue ↔ import-csv-batch-api.js
 *
 * Real units: list.vue + import-csv-batch-api.js
 * Boundary mocked: @/api HTTP client only
 *
 * Verifies:
 *   - list view forwards moduleName / filter / limit / offset to getCsvBatchesApi
 *   - the transformed item shape is consumable by every column slot template
 *   - getCsvBatch modName mapping for every moduleName branch
 *   - the v-if/v-else-if chain picks the right ImportCsvContainer variant
 *   - backLink computed produces the right route per moduleName
 *   - tableColumns includes the right per-moduleName extra column
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import api from '@/api'

// ── Mutable route / portal state — each test mutates these before mounting ──
const routeState = { params: { moduleName: 'asset' }, query: {} }
const portalState = { value: false }

// ── Mock dependencies the API file imports ────────────────────────
vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => portalState.value),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((p, op, v, t) => ({ p, op, v, t })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

// ── Mock non-contract collaborators of list.vue ───────────────────
vi.mock('vue-router', () => ({
  useRoute: () => routeState,
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(portalState.value) }),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ isRtl: false }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, sub) => `/${mod}${sub ? '/' + sub : ''}`),
  }),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  // Only `asset` is recognized as an asset-type — keeps the v-if branch coverage clean
  getAssetTypeSystemName: { asset: 'asset' },
}))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  discoveryTypeOptions: () => [{ key: 'snmp', text: 'SNMP' }],
  ipRangeTypeOptions: () => [{ key: 'ipv4', text: 'IPv4' }],
}))

vi.mock('@/components/import-csv/import-csv-container.vue', () => ({
  default: {
    name: 'ImportCsvContainer',
    props: ['moduleName', 'subModuleName', 'userType', 'refModel', 'projectId'],
    template: `<div class="import-csv-container"
      :data-module="moduleName"
      :data-sub="subModuleName"
      :data-user-type="userType"
      :data-ref-model="refModel"
      :data-project-id="projectId" />`,
  },
}))
vi.mock('@/components/providers/auto-refresh-provider.vue', () => ({
  default: { name: 'AutoRefreshProvider', template: '<div><slot /></div>' },
}))

vi.mock('@/filters/datetime', () => ({ default: (ts) => `dt(${ts})` }))
vi.mock('@/filters/duration', () => ({ default: (ms) => `dur(${ms})` }))

vi.mock('@/constants', () => ({
  default: {
    PRODUCTVENDOR: 'productvendor',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    USER: 'user',
    CATEGORY: 'category',
    CREDENTIAL: 'credential',
    IP_NETWORK: 'ip_network',
    CLOUD_NETWORK: 'cloud_network',
    SERVICE_CATALOG: 'service_catalog',
    TASK: 'task',
    PRODUCT: 'product',
    IPRANGELOCATION: 'ip_range_location',
  },
}))

// ── FlotoCrudContainer stub: actually invokes fetchFn and renders rows ────
const CrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns', 'asTable'],
  data() {
    return { items: [], loaded: false }
  },
  mounted() {
    // Defer until parent's onMounted has run (parent.mounted fires after child.mounted)
    setTimeout(async () => {
      const result = await this.fetchFn(20, 0)
      this.items = result.items || []
      this.loaded = true
    }, 0)
  },
  template: `
    <div class="crud-container-stub">
      <div class="add-controls"><slot name="add-controls" :refresh-list="() => {}" /></div>
      <table v-if="loaded">
        <tbody>
          <tr v-for="item in items" :key="item.id" class="row">
            <slot name="batchNumber" :item="item" />
            <slot name="status" :item="item" />
            <slot name="successRecordCount" :item="item" />
            <slot name="failedRecordCount" :item="item" />
            <slot name="totalCount" :item="item" />
            <slot name="endTime" :item="item" />
            <slot name="processingTime" :item="item" />
          </tr>
        </tbody>
      </table>
    </div>
  `,
}

// ── FlotoPageHeader stub that renders the named `after-title` slot
// (the global stub in setup.js only renders the default slot, which would
// hide the ImportCsvContainer variants we need to assert against)
const FlotoPageHeaderStub = {
  name: 'FlotoPageHeader',
  props: ['title', 'usePadding', 'useDivider'],
  template: `
    <div class="page-header">
      <div class="title">{{ title }}</div>
      <div class="back-slot"><slot name="back-button" /></div>
      <div class="after-title"><slot name="after-title" /></div>
      <div class="default-slot"><slot /></div>
    </div>
  `,
}

import List from '../list.vue'

const sampleRaw = {
  id: 1,
  name: 'BATCH-001',
  status: 'success',
  createdTime: 1000,
  startTime: 500,
  endTime: 2000,
  totalCount: 10,
  successRecordCount: 7,
  failedRecordCount: 3,
  createdById: 99,
  importFileType: 'csv',
  model: 'asset',
}

function setRoute({ moduleName, query = {} } = {}) {
  routeState.params = { moduleName }
  routeState.query = query
}

async function mountList() {
  const wrapper = mount(List, {
    global: {
      stubs: {
        FlotoCrudContainer: CrudContainerStub,
        FlotoPageHeader: FlotoPageHeaderStub,
      },
    },
  })
  // Wait for parent onMounted, then for the deferred fetch in the crud stub.
  await wrapper.vm.$nextTick()
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
  await wrapper.vm.$nextTick()
  return wrapper
}

beforeEach(() => {
  vi.clearAllMocks()
  portalState.value = false
  setRoute({ moduleName: 'asset' })
  api.post.mockResolvedValue({
    objectList: [sampleRaw, { ...sampleRaw, id: 2, name: 'BATCH-002', successRecordCount: 5 }],
    totalCount: 2,
  })
})

// ─────────────────────────────────────────────────────────────────
describe('list.vue ↔ import-csv-batch-api integration', () => {
  it('mounts and triggers a real call through the api module', async () => {
    await mountList()
    expect(api.post).toHaveBeenCalledTimes(1)
    expect(api.post.mock.calls[0][0]).toBe('/asset/batch/search/byqual')
    expect(api.post.mock.calls[0][2]).toMatchObject({
      params: { size: 20, offset: 0 },
      notify: false,
    })
  })

  it('renders rows from the transformed response (transformer ↔ template wiring)', async () => {
    const wrapper = await mountList()
    const rows = wrapper.findAll('tr.row')
    expect(rows).toHaveLength(2)

    expect(rows[0].text()).toContain('BATCH-001')
    expect(rows[1].text()).toContain('BATCH-002')
    expect(rows[0].text()).toContain('Success')
    expect(rows[0].text()).toContain('7') // successRecordCount
    expect(rows[0].text()).toContain('3') // failedRecordCount
    expect(rows[0].text()).toContain('10') // totalCount
    expect(rows[0].text()).toContain('dt(2000)') // endTime
    expect(rows[0].text()).toContain('dur(1500)') // processingTime
  })

  it('handles an empty response without errors', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const wrapper = await mountList()
    expect(wrapper.findAll('tr.row')).toHaveLength(0)
  })
})

// ─────────────────────────────────────────────────────────────────
describe('list.vue — getCsvBatch modName mapping', () => {
  it('requester → /user/batch/search/byqual', async () => {
    setRoute({ moduleName: 'requester' })
    await mountList()
    expect(api.post.mock.calls[0][0]).toBe('/user/batch/search/byqual')
  })

  it('technician → /user/batch/search/byqual', async () => {
    setRoute({ moduleName: 'technician' })
    await mountList()
    expect(api.post.mock.calls[0][0]).toBe('/user/batch/search/byqual')
  })

  it('request + ?type=category → /category/batch/search/byqual', async () => {
    setRoute({ moduleName: 'request', query: { type: 'category' } })
    await mountList()
    expect(api.post.mock.calls[0][0]).toBe('/category/batch/search/byqual')
  })

  it('asset + ?type=category → /category/batch/search/byqual', async () => {
    setRoute({ moduleName: 'asset', query: { type: 'category' } })
    await mountList()
    expect(api.post.mock.calls[0][0]).toBe('/category/batch/search/byqual')
  })

  it('task + ?id=42 → /task/batch/search/byqual with projectId filter', async () => {
    setRoute({ moduleName: 'task', query: { id: '42' } })
    await mountList()
    expect(api.post.mock.calls[0][0]).toBe('/task/batch/search/byqual')
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toMatchObject({ p: 'projectId', v: 42 })
  })

  it('credential (default branch) → /credential/batch/search/byqual', async () => {
    setRoute({ moduleName: 'credential' })
    await mountList()
    expect(api.post.mock.calls[0][0]).toBe('/credential/batch/search/byqual')
  })

  it('portal login forces moduleName to request and prefixes /cportal', async () => {
    portalState.value = true
    setRoute({ moduleName: 'ignored' })
    await mountList()
    expect(api.post.mock.calls[0][0]).toBe('/cportal/request/batch/search/byqual')
  })
})

// ─────────────────────────────────────────────────────────────────
describe('list.vue — ImportCsvContainer slot variants', () => {
  it('asset uses asset-type variant (subModuleName + moduleName=asset)', async () => {
    setRoute({ moduleName: 'asset' })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.exists()).toBe(true)
    expect(c.attributes('data-module')).toBe('asset')
    expect(c.attributes('data-sub')).toBe('asset')
  })

  it('requester uses user-type variant', async () => {
    setRoute({ moduleName: 'requester' })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.attributes('data-module')).toBe('user')
    expect(c.attributes('data-user-type')).toBe('requester')
  })

  it('technician uses user-type variant', async () => {
    setRoute({ moduleName: 'technician' })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.attributes('data-module')).toBe('user')
    expect(c.attributes('data-user-type')).toBe('technician')
  })

  it('request + ?type=category uses category variant with refModel', async () => {
    setRoute({ moduleName: 'request', query: { type: 'category' } })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.attributes('data-module')).toBe('category')
    expect(c.attributes('data-ref-model')).toBe('request')
  })

  it('change (no type query) uses ticket variant with moduleName=change', async () => {
    setRoute({ moduleName: 'change' })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.attributes('data-module')).toBe('change')
    expect(c.attributes('data-ref-model')).toBe('change')
  })

  it('service_catalog uses service-catalog variant', async () => {
    setRoute({ moduleName: 'service_catalog' })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.attributes('data-module')).toBe('service_catalog')
    expect(c.attributes('data-ref-model')).toBe('service_catalog')
  })

  it('task uses task variant with parsed projectId', async () => {
    setRoute({ moduleName: 'task', query: { id: '7' } })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.attributes('data-module')).toBe('task')
    expect(c.attributes('data-ref-model')).toBe('task')
    expect(c.attributes('data-project-id')).toBe('7')
  })

  it('credential falls through to the default variant (no sub/refModel/userType)', async () => {
    setRoute({ moduleName: 'credential' })
    const wrapper = await mountList()
    const c = wrapper.find('.import-csv-container')
    expect(c.attributes('data-module')).toBe('credential')
    expect(c.attributes('data-sub')).toBeUndefined()
    expect(c.attributes('data-ref-model')).toBeUndefined()
    expect(c.attributes('data-user-type')).toBeUndefined()
  })
})

// ─────────────────────────────────────────────────────────────────
describe('list.vue — backLink computed branches', () => {
  const cases = [
    { moduleName: 'asset', expected: '/asset' },
    { moduleName: 'cmdb', expected: '/cmdb' },
    { moduleName: 'contract', expected: '/contract' },
    { moduleName: 'project', expected: '/project' },
    { moduleName: 'product', expected: '/asset-management/product-catalog' },
    { moduleName: 'productvendor', expected: '/asset-management/product-catalog' },
    { moduleName: 'vendor', expected: '/asset-management/vendor-catalog' },
    { moduleName: 'manufacturer', expected: '/asset-management/manufacturer-catalog' },
    { moduleName: 'requester', expected: '/users' },
    { moduleName: 'technician', expected: '/users' },
    { moduleName: 'department', expected: '/organization/department' },
    { moduleName: 'location', expected: '/organization/location' },
    { moduleName: 'software_license', expected: '/software-license' },
    { moduleName: 'snmp_property', expected: '/asset-management/snmp-custom-properties' },
    { moduleName: 'snmp_property_device', expected: '/asset-management/snmp-custom-properties' },
    { moduleName: 'ip_network', expected: '/asset-management/discovery' },
    { moduleName: 'cloud_network', expected: '/asset-management/discovery' },
    { moduleName: 'private_cloud_network', expected: '/asset-management/discovery' },
    { moduleName: 'credential', expected: '/asset-management/credentials' },
    { moduleName: 'request', query: { type: 'category' }, expected: '/category' },
    { moduleName: 'asset', query: { type: 'category' }, expected: '/category' },
    { moduleName: 'request', expected: '/ticket' },
    { moduleName: 'service_catalog', expected: '/ticket' },
    { moduleName: 'request', portal: true, expected: '/support-portal/my-requests' },
    { moduleName: 'task', query: { id: '5' }, expected: '/project/view' },
    { moduleName: 'ip_range_location', expected: '/asset-management/ipRangeLocation' },
  ]

  for (const c of cases) {
    const label = `${c.moduleName}${c.query ? ' ?' + new URLSearchParams(c.query).toString() : ''}${c.portal ? ' [portal]' : ''}`
    it(`backLink for ${label} → ${c.expected}`, async () => {
      portalState.value = !!c.portal
      setRoute({ moduleName: c.moduleName, query: c.query || {} })
      const wrapper = await mountList()
      expect(wrapper.vm.backLink).toBe(c.expected)
    })
  }
})

// ─────────────────────────────────────────────────────────────────
describe('list.vue — tableColumns per moduleName', () => {
  it('credential adds the discoveryType column', async () => {
    setRoute({ moduleName: 'credential' })
    const wrapper = await mountList()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('discoveryType')
    expect(keys).not.toContain('ipRangeType')
    expect(keys).not.toContain('cloudType')
  })

  it('ip_network adds the ipRangeType column', async () => {
    setRoute({ moduleName: 'ip_network' })
    const wrapper = await mountList()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('ipRangeType')
    expect(keys).not.toContain('discoveryType')
  })

  it('cloud_network adds the cloudType column', async () => {
    setRoute({ moduleName: 'cloud_network' })
    const wrapper = await mountList()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('cloudType')
  })

  it('asset (default) has none of discoveryType/ipRangeType/cloudType', async () => {
    setRoute({ moduleName: 'asset' })
    const wrapper = await mountList()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('discoveryType')
    expect(keys).not.toContain('ipRangeType')
    expect(keys).not.toContain('cloudType')
  })
})

describe('list.vue — task back link on the portal', () => {
  it('returns to the support-portal project view', async () => {
    portalState.value = true
    setRoute({ moduleName: 'task', query: { id: '5' } })
    const wrapper = await mountList()
    // Portal mount forces moduleName to request, so drive the task branch directly.
    wrapper.vm.$.setupState.moduleName = 'task'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.backLink).toBe('/support-portal/view-project')
  })
})
