import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins, mountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRoute: vi.fn(() => ({ params: { moduleName: 'request' } })),
  }
})

// Mimics real vue-i18n: t()/tc() throw when the key isn't a string/number
// (production build throws `SyntaxError: 17` — @intlify CoreErrorCodes.INVALID_ARGUMENT —
// when a non-string key such as `undefined`/`null` is passed).
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => {
      if (typeof k !== 'string' && typeof k !== 'number') {
        throw new SyntaxError('17')
      }
      return k
    },
  })),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({
    fetchForm: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    TASK: 'task',
    ASSET: 'asset',
    SERVICE_CATALOG: 'serviceCatalog',
    FORM_RULES: 'form-rules',
  },
}))

vi.mock('../../form-rules-api', () => ({
  getFormRulesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteFormRuleApi: vi.fn().mockResolvedValue({}),
  bulkUpdateFormRuleApi: vi.fn().mockResolvedValue({}),
  getSupportDataApi: vi.fn().mockResolvedValue({}),
  createFormRuleApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateFormRuleApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('@modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({ fields: [] }),
}))

vi.mock('../../components/form-rules-form.vue', () => ({
  default: {
    name: 'FormRulesForm',
    template: '<div />',
    props: ['formData', 'resetForm', 'moduleName', 'parentResourceId'],
  },
}))

vi.mock('@components/automation-filter-picker.vue', () => ({
  default: { name: 'AutomationFilterPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('../../components/action-menu-items/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />', props: ['moduleName'] },
}))

import { useRoute } from 'vue-router'
import {
  getFormRulesApi,
  deleteFormRuleApi,
  createFormRuleApi,
  updateFormRuleApi,
  bulkUpdateFormRuleApi,
  getSupportDataApi,
} from '../../form-rules-api'
import FormRulesList from '../list.vue'

describe('FormRulesList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRoute).mockReturnValue({ params: { moduleName: 'request' } })
    vi.mocked(getFormRulesApi).mockResolvedValue({ items: [], total: 0 })
    vi.mocked(deleteFormRuleApi).mockResolvedValue({})
    vi.mocked(createFormRuleApi).mockResolvedValue({ id: 1 })
    vi.mocked(updateFormRuleApi).mockResolvedValue({ id: 1 })
    vi.mocked(bulkUpdateFormRuleApi).mockResolvedValue({})
    vi.mocked(getSupportDataApi).mockResolvedValue({})
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    expect(wrapper.exists()).toBe(true)
  })

  // Improvement 50439: needed to name a deleted catalog item field.
  it('passes the catalog item id to the rule form', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesList, {
      // the catalog item page embeds the list; standalone, the AdminPage stub renders no slot
      props: { parentModule: 'service_catalog', parentResourceId: 3 },
      global: {
        stubs: {
          FlotoCrudContainer: {
            template: '<div><slot name="form-items" :item="{}" :reset-form="() => {}" /></div>',
          },
        },
      },
    })
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FormRulesForm' }).props('parentResourceId')).toBe(3)
  })

  it('starts with loading=true', () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    expect(wrapper.vm.loading).toBe(true)
  })

  it('loading becomes false after getSupportedData resolves', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
  })

  it('moduleName falls back to request when no route param', () => {
    vi.mocked(useRoute).mockReturnValue({ params: {} })
    const wrapper = shallowMountWithPlugins(FormRulesList)
    expect(wrapper.vm.moduleName).toBe('request')
  })

  it('moduleName uses route param when provided', () => {
    vi.mocked(useRoute).mockReturnValue({ params: { moduleName: 'change' } })
    const wrapper = shallowMountWithPlugins(FormRulesList)
    expect(wrapper.vm.moduleName).toBe('change')
  })

  it('moduleName uses parentModule prop when provided', () => {
    vi.mocked(useRoute).mockReturnValue({ params: { moduleName: 'request' } })
    const wrapper = shallowMountWithPlugins(FormRulesList, {
      props: { parentModule: 'service-catalog' },
    })
    expect(wrapper.vm.moduleName).toBe('service-catalog')
  })

  it('tableColumns includes formRuleUserType for request module', () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('formRuleUserType')
  })

  it('tableColumns excludes formRuleUserType for change module', () => {
    vi.mocked(useRoute).mockReturnValue({ params: { moduleName: 'change' } })
    const wrapper = shallowMountWithPlugins(FormRulesList)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('formRuleUserType')
  })

  it('getFormRules calls getFormRulesApi with correct params', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    wrapper.vm.filterType = 'enabled'
    await wrapper.vm.getFormRules(10, 0)
    expect(getFormRulesApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'request', filterType: 'enabled' }),
      10,
      0
    )
  })

  it('deleteFormRule calls deleteFormRuleApi with item id', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    await wrapper.vm.deleteFormRule({ id: 7 })
    expect(deleteFormRuleApi).toHaveBeenCalledWith(7)
  })

  it('createFormRule calls createFormRuleApi and sets enabled=true', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    await wrapper.vm.createFormRule({ name: 'Rule A' })
    expect(createFormRuleApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ name: 'Rule A', enabled: true })
    )
  })

  it('updateFormRule calls updateFormRuleApi', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    await wrapper.vm.updateFormRule({ id: 1, name: 'Updated' })
    expect(updateFormRuleApi).toHaveBeenCalledWith({ id: 1, name: 'Updated' })
  })

  it('bulkUpdateFormRule calls bulkUpdateFormRuleApi', async () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    await wrapper.vm.bulkUpdateFormRule([{ id: 1, order: 1 }])
    expect(bulkUpdateFormRuleApi).toHaveBeenCalledWith('request', [{ id: 1, order: 1 }])
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    const refreshList = vi.fn()
    wrapper.vm.applyCriteria({ quals: [{ field: 'name' }] }, refreshList)
    expect(wrapper.vm.searchCriterias).toEqual({ quals: [{ field: 'name' }] })
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleFilteTypeChange updates filterType and calls refreshList', () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    const refreshList = vi.fn()
    wrapper.vm.handleFilteTypeChange('disabled', refreshList)
    expect(wrapper.vm.filterType).toBe('disabled')
    expect(refreshList).toHaveBeenCalled()
  })

  it('toggleRule calls updateFn with item', () => {
    const wrapper = shallowMountWithPlugins(FormRulesList)
    const updateFn = vi.fn()
    wrapper.vm.toggleRule({ id: 1, enabled: false }, updateFn)
    expect(updateFn).toHaveBeenCalledWith({ id: 1, enabled: false })
  })

  // Regression: TFS-42843 — a form rule with a null formRuleExecutionOn/
  // formRuleUserType/formRuleEvent used to call tc(null), which vue-i18n
  // throws on (surfaced in production as "SyntaxError: 17"), breaking the
  // whole list render.
  describe('nullable enum columns (TFS-42843)', () => {
    const nullFieldsStub = {
      name: 'FlotoCrudContainer',
      template: `
        <div>
          <slot name="formRuleExecutionOn" :item="item" />
          <slot name="formRuleUserType" :item="item" />
          <slot name="formRuleEvent" :item="item" />
        </div>
      `,
      data() {
        return {
          item: { formRuleExecutionOn: null, formRuleUserType: null, formRuleEvent: null },
        }
      },
    }

    const populatedFieldsStub = {
      name: 'FlotoCrudContainer',
      template: `
        <div>
          <slot name="formRuleExecutionOn" :item="item" />
          <slot name="formRuleUserType" :item="item" />
          <slot name="formRuleEvent" :item="item" />
        </div>
      `,
      data() {
        return {
          item: {
            formRuleExecutionOn: 'on_create_and_update',
            formRuleUserType: 'all_users',
            formRuleEvent: 'on_form_load',
          },
        }
      },
    }

    it('does not throw and renders blank cells when values are null', async () => {
      const wrapper = mountWithPlugins(FormRulesList, {
        props: { parentModule: 'service-catalog' },
        global: { stubs: { FlotoCrudContainer: nullFieldsStub } },
      })

      let caught = null
      try {
        await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
        await wrapper.vm.$nextTick()
      } catch (e) {
        caught = e
      }

      expect(caught).toBeNull()
      const cells = wrapper.findAll('td')
      expect(cells.length).toBe(3)
      cells.forEach((td) => expect(td.text()).toBe(''))
    })

    it('still renders the translated value when values are present', async () => {
      const wrapper = mountWithPlugins(FormRulesList, {
        props: { parentModule: 'service-catalog' },
        global: { stubs: { FlotoCrudContainer: populatedFieldsStub } },
      })

      await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
      await wrapper.vm.$nextTick()

      expect(wrapper.text()).toContain('on_create_and_update')
      expect(wrapper.text()).toContain('all_users')
      expect(wrapper.text()).toContain('on_form_load')
    })
  })
})
