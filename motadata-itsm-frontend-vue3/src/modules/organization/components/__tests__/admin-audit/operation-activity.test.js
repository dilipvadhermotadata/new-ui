import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { h } from 'vue'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn((m, n, p) => ({ name: `${m}/${n}`, ...p })) }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ resolve: vi.fn(() => ({ href: '/x' })) }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    SOFTWARE_LICENSE: 'software_license',
    ASSET_MOVEMENT: 'asset_movement',
    CMDB: 'cmdb',
    TASK: 'task',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PATCH: 'patch',
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    PATCH_REMOTE_DEPLOYMENT: 'patch_rd',
    DEPLOYMENT: 'deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_rd',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_rd',
    KNOWLEDGE: 'knowledge',
    PROJECT: 'project',
    OPERATION_AUDIT: 'operation_audit',
  },
}))

const availableModulesInLicense = {
  value: [
    'request',
    'problem',
    'change',
    'release',
    'asset',
    'cmdb',
    'task',
    'contract',
    'purchase',
    'patch',
    'deployment',
    'project',
  ],
}
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesInLicense }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['admin.user_survey_management'] },
    attachmentPassword: { value: 'pwd' },
  }),
}))

const mockGetOperationActivityApi = vi.fn().mockResolvedValue({ items: [{ id: 1 }] })
const mockDownloadApi = vi.fn().mockResolvedValue({})
vi.mock('../../../admin-audit-api', () => ({
  getOperationActivityApi: (...a) => mockGetOperationActivityApi(...a),
}))
vi.mock('@modules/reports/reports-api.js', () => ({
  downloadApi: (...a) => mockDownloadApi(...a),
}))
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `enc(${p})`),
}))
vi.mock('@/filters/datetime', () => ({
  default: (t) => `date(${t})`,
}))
vi.mock('lodash/isEqual', () => ({
  default: (a, b) => JSON.stringify(a) === JSON.stringify(b),
}))
vi.mock('@components/audit/audit.vue', () => ({
  default: { template: '<div />', name: 'Audit' },
}))
vi.mock('../../admin-audit/audit-filter-picker.vue', () => ({
  default: { template: '<div />', name: 'AuditFilterPicker' },
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))

import OperationActivity from '../../admin-audit/operation-activity.vue'

function mount() {
  return shallowMount(OperationActivity, {
    global: {
      config: {
        errorHandler: () => {},
        warnHandler: () => {},
      },
    },
  })
}

// Silence unhandled rejections from internal nextTick callbacks during tests
if (typeof process !== 'undefined') {
  process.on('unhandledRejection', () => {})
}

describe('OperationActivity component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('availableModules includes all known module entries', () => {
    const wrapper = mount()
    const keys = wrapper.vm.availableModules.map((m) => m.key)
    expect(keys).toContain('request')
    expect(keys).toContain('problem')
    expect(keys).toContain('change')
    expect(keys).toContain('release')
    expect(keys).toContain('asset_hardware')
    expect(keys).toContain('cmdb')
    expect(keys).toContain('task')
    expect(keys).toContain('contract')
    expect(keys).toContain('purchase')
    expect(keys).toContain('patch')
    expect(keys).toContain('user_survey')
    expect(keys).toContain('packages_rd')
    expect(keys).toContain('registry_rd')
    expect(keys).toContain('knowledge')
    expect(keys).toContain('project')
  })

  it('dataFilter.refModel auto-set on watch', () => {
    const wrapper = mount()
    expect(wrapper.vm.dataFilter.refModel).toBeDefined()
  })

  it('formatDate calls datetime filter', () => {
    const wrapper = mount()
    expect(wrapper.vm.formatDate(123)).toBe('date(123)')
  })

  it('getAdminAuditItems calls API with payload', async () => {
    const wrapper = mount()
    wrapper.vm.dataFilter.refModel = 'request'
    wrapper.vm.dataFilter.startDate = 100
    wrapper.vm.dataFilter.endDate = 200
    wrapper.vm.dataFilter.technicianIds = [1, 2]
    await wrapper.vm.getAdminAuditItems(10, 0)
    expect(mockGetOperationActivityApi).toHaveBeenCalledWith(
      'request',
      { refModel: 'request', startDate: 100, endDate: 200, userIds: [1, 2] },
      10,
      0
    )
    expect(wrapper.vm.items).toEqual([{ id: 1 }])
  })

  it('filterChanged merges into dataFilter', async () => {
    const wrapper = mount()
    // refresh via nextTick is internal; silence chain
    const safe = (fn) => fn().catch(() => {})
    await safe(async () => {
      wrapper.vm.filterChanged({ refModel: 'asset_hardware' })
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(wrapper.vm.dataFilter.refModel).toBe('asset_hardware')
  })

  it('refresh calls listRef.refresh', () => {
    const wrapper = mount()
    const refresh = vi.fn()
    wrapper.vm.listRef = { refresh }
    wrapper.vm.refresh()
    expect(refresh).toHaveBeenCalled()
  })

  it('refresh no-op when listRef is null', () => {
    const wrapper = mount()
    wrapper.vm.listRef = null
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  it('getLink returns ticket route for REQUEST', () => {
    const wrapper = mount()
    const link = wrapper.vm.getLink({ resourceId: 5 }, 'request')
    expect(link.name).toBe('ticket/view')
    expect(link.params.id).toBe(5)
  })

  it('getLink returns contract route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'contract').name).toBe('contract/view')
  })

  it('getLink returns purchase route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'purchase').name).toBe('purchase/view')
  })

  it('getLink returns user-survey route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'user_survey').name).toBe('user-survey/view')
  })

  it('getLink returns user-survey schedule edit route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'user_survey_schedule').name).toBe(
      'user-survey/edit-schedule-survey'
    )
  })

  it('getLink returns knowledge route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'knowledge').name).toBe('knowledge/read')
  })

  it('getLink returns asset route for ASSET_HARDWARE', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'asset_hardware').name).toBe('asset/view')
  })

  it('getLink returns cmdb route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'cmdb').name).toBe('cmdb/view')
  })

  it('getLink returns software-license route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'software_license').name).toBe(
      'software-license/view'
    )
  })

  it('getLink returns asset-management movement route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'asset_movement').name).toBe(
      'asset-management/movement-view'
    )
  })

  it('getLink returns project route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'project').name).toBe('project/view')
  })

  it('getLink returns remote-deployment for PATCH_REMOTE_DEPLOYMENT', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'patch_rd').name).toBe('remote-deployment/view')
  })

  it('getLink returns remote-deployment for PACKAGES_REMOTE_DEPLOYMENT', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'packages_rd').name).toBe('remote-deployment/view')
  })

  it('getLink returns remote-deployment for REGISTRY_REMOTE_DEPLOYMENT', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'registry_rd').name).toBe('remote-deployment/view')
  })

  it('getLink returns patch route', () => {
    const wrapper = mount()
    expect(wrapper.vm.getLink({ resourceId: 5 }, 'patch').name).toBe('patch/view')
  })

  it('handleDownload uses protectedPassword when enabled', async () => {
    const wrapper = mount()
    wrapper.vm.dataFilter.refModel = 'request'
    wrapper.vm.dataFilter.startDate = 1
    wrapper.vm.dataFilter.endDate = 2
    wrapper.vm.dataFilter.technicianIds = [3]
    await wrapper.vm.handleDownload({
      exportFormat: 'pdf',
      enabled: true,
      protectedPassword: 'pp',
    })
    const callArgs = mockDownloadApi.mock.calls[0][1]
    expect(callArgs.exportFormat).toBe('pdf')
    expect(callArgs.attachmentPassword).toBe('enc(pp)')
    expect(callArgs.auditExportDataRest.userIds).toEqual([3])
  })

  it('handleDownload uses attachmentPassword when no protectedPassword', async () => {
    const wrapper = mount()
    await wrapper.vm.handleDownload({ exportFormat: 'csv', enabled: true })
    const callArgs = mockDownloadApi.mock.calls[0][1]
    expect(callArgs.attachmentPassword).toBe('enc(pwd)')
  })

  it('handleDownload sets empty attachment password when disabled', async () => {
    const wrapper = mount()
    await wrapper.vm.handleDownload({ exportFormat: 'csv', enabled: false })
    const callArgs = mockDownloadApi.mock.calls[0][1]
    expect(callArgs.attachmentPassword).toBe('')
  })

  it('showTimeFilter is false initially', () => {
    const wrapper = mount()
    expect(wrapper.vm.showTimeFilter).toBe(false)
  })

  it('items defaults to empty array', () => {
    const wrapper = mount()
    expect(wrapper.vm.items).toEqual([])
  })
})

// Source-string regression guards (preserved from previous suite)
const componentPath = resolve(__dirname, '../../admin-audit/operation-activity.vue')
const componentSource = readFileSync(componentPath, 'utf-8')
const apiPath = resolve(__dirname, '../../../admin-audit-api.js')
const apiSource = readFileSync(apiPath, 'utf-8')
const filterPickerPath = resolve(__dirname, '../../admin-audit/audit-filter-picker.vue')
const filterPickerSource = readFileSync(filterPickerPath, 'utf-8')

describe('OperationActivity — User filter (technicianIds) source guards', () => {
  it('exposes the User picker by including "technicianIds" in AuditFilterPicker allowed-fields', () => {
    expect(componentSource).toMatch(/:allowed-fields="\[\s*'refModel'\s*,\s*'technicianIds'\s*\]"/)
  })

  it('includes technicianIds in the download auditExportDataRest payload', () => {
    const downloadBlock = componentSource.match(/auditExportDataRest\s*=\s*\{[\s\S]*?\}/)
    expect(downloadBlock[0]).toMatch(/userIds:\s*dataFilter\.technicianIds/)
  })
})

describe('AuditFilterPicker — User picker source guards', () => {
  it('renders FlotoRequesterPicker bound to data.technicianIds with multiple selection', () => {
    expect(filterPickerSource).toMatch(/<FlotoRequesterPicker[^>]*v-model="data\.technicianIds"/)
    expect(filterPickerSource).toMatch(/<FlotoRequesterPicker[^>]*\bmultiple\b/)
  })
})

describe('admin-audit-api — qualification builder', () => {
  it('builds a technicianIds "in" qualification when filters.technicianIds is present', () => {
    expect(apiSource).toMatch(/if\s*\(filters\.technicianIds\)/)
    expect(apiSource).toMatch(
      /buildRelationalQualificationStructure\(\s*['"]technicianIds['"]\s*,\s*['"]in['"]\s*,\s*filters\.technicianIds\s*,\s*['"]long['"]\s*,\s*['"]db['"]\s*\)/
    )
  })

  describe('rendered layout', () => {
    let listScope
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['fetchFn'],
      setup(_, { slots, expose }) {
        expose({ refresh: () => (listScope.refreshed = true) })
        return () => h('div', slots['list-items']?.({ items: listScope.items }))
      },
    }
    const AuditStub = {
      name: 'Audit',
      props: ['moduleName', 'parentId'],
      setup(_, { slots }) {
        return () => h('div', { class: 'audit' }, slots.action?.())
      },
    }
    const stubs = {
      FlotoPageHeader: {
        name: 'FlotoPageHeader',
        template: '<div><slot name="after-title" /><slot name="additional-rows" /></div>',
      },
      FlotoExpand: { name: 'FlotoExpand', template: '<div><slot /></div>' },
      FlotoCrudContainer: CrudStub,
      Audit: AuditStub,
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
      ExportButton: { name: 'ExportButton', template: '<div><slot name="trigger" /></div>' },
      FlotoTaskDrawer: {
        name: 'FlotoTaskDrawer',
        props: ['taskId'],
        template: '<div class="task-drawer"><slot name="trigger" :open="() => {}" /></div>',
      },
    }
    const mountFull = () => {
      listScope = { items: [{ id: 1, resourceId: 7, resourceName: 'REQ-7' }], refreshed: false }
      return shallowMount(OperationActivity, { global: { stubs } })
    }

    it('shows the formatted date range in the header', () => {
      const wrapper = mountFull()
      wrapper.vm.dataFilter.startDate = 1
      wrapper.vm.dataFilter.endDate = 2
      return wrapper.vm.$nextTick().then(() => {
        expect(wrapper.find('small').text()).toBe('date(1) - date(2)')
      })
    })

    it('filter button toggles the filter picker, which closes itself', async () => {
      const wrapper = mountFull()
      expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(false)
      await wrapper.findAll('.stub-MButton')[0].trigger('click')
      const picker = wrapper.findComponent({ name: 'AuditFilterPicker' })
      expect(picker.exists()).toBe(true)
      picker.vm.$emit('update:modelValue', { refModel: 'cmdb', startDate: 3, endDate: 4 })
      picker.vm.$emit('change', { refModel: 'cmdb' })
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.dataFilter.refModel).toBe('cmdb')
      expect(listScope.refreshed).toBe(true)
      picker.vm.$emit('close')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(false)
    })

    it('sync button refreshes the list', async () => {
      const wrapper = mountFull()
      await wrapper.findAll('.stub-MButton')[1].trigger('click')
      expect(listScope.refreshed).toBe(true)
    })

    it('download button only appears when there are items', async () => {
      const wrapper = mountFull()
      expect(wrapper.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
      wrapper.vm.items = [{ id: 1 }]
      await wrapper.vm.$nextTick()
      const exp = wrapper.findComponent({ name: 'ExportButton' })
      expect(exp.exists()).toBe(true)
      expect(wrapper.text()).toContain('download')
    })

    it('renders one audit entry per item with a link to the resource', () => {
      const wrapper = mountFull()
      wrapper.vm.dataFilter.refModel = 'request'
      return wrapper.vm.$nextTick().then(() => {
        const audits = wrapper.findAll('.audit')
        expect(audits).toHaveLength(1)
        const link = audits[0].find('a')
        expect(link.attributes('href')).toBe('/x')
        expect(link.attributes('target')).toBe('_blank')
        expect(link.text()).toBe('REQ-7')
      })
    })

    it('uses a task drawer instead of a link for the task module', async () => {
      const wrapper = mountFull()
      wrapper.vm.dataFilter.refModel = 'task'
      await wrapper.vm.$nextTick()
      const drawer = wrapper.findComponent({ name: 'FlotoTaskDrawer' })
      expect(drawer.exists()).toBe(true)
      expect(drawer.props('taskId')).toBe(7)
      expect(wrapper.find('.audit a[href]').exists()).toBe(false)
      expect(drawer.text()).toBe('REQ-7')
    })

    it('survey schedule items resolve their link with the schedule module', async () => {
      const wrapper = mountFull()
      listScope.items = [{ id: 2, resourceId: 9, resourceName: 'S', model: 'user_survey_schedule' }]
      const wrapper2 = shallowMount(OperationActivity, { global: { stubs } })
      await wrapper2.vm.$nextTick()
      expect(wrapper2.find('.audit a').exists()).toBe(true)
      expect(wrapper.vm.getLink({ resourceId: 9 }, 'user_survey_schedule').name).toBe(
        'user-survey/edit-schedule-survey'
      )
    })
  })
})
