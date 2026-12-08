import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

const {
  mockFetchCategoryConfig,
  mockFetchDepartmentConfig,
  mockLocationConfigFetch,
  mockUpdateHierarchyConfigApi,
} = vi.hoisted(() => ({
  mockFetchCategoryConfig: vi.fn(),
  mockFetchDepartmentConfig: vi.fn(),
  mockLocationConfigFetch: vi.fn(),
  mockUpdateHierarchyConfigApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: vi.fn(() => ({
      availableModules: ref(['request', 'problem', 'change', 'release', 'asset']),
    })),
  }
})

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({
    enableMsp: { value: false },
  })),
  useMspConfigMethods: vi.fn(() => ({
    fetchMspConfigs: vi.fn(),
  })),
}))

vi.mock('@/state/category/helpers', () => ({
  useCategoryConfigComputed: vi.fn(() => ({
    categoryConfig: {
      value: {
        allowedRequestLeafNode: true,
        reportHierarchy: false,
        categoryPrefixList: [
          {
            managedModel: 'request',
            defaultCategoryPrefix: 'REQ',
            startingNumber: 1000,
            numberPadding: 2,
            companyWisePrefix: [],
            currentTicketNumber: 50,
          },
        ],
      },
    },
  })),
  useCategoryConfigMethods: vi.fn(() => ({
    fetchCategoryConfig: mockFetchCategoryConfig,
  })),
}))

vi.mock('@/state/department/helpers', () => ({
  useDepartmentConfigComputed: vi.fn(() => ({
    departmentConfig: { value: { allowedRequestLeafNode: false, reportHierarchy: false } },
  })),
  useDepartmentConfigMethods: vi.fn(() => ({
    fetchDepartmentConfig: mockFetchDepartmentConfig,
  })),
}))

vi.mock('@/state/location/helpers', () => ({
  useLocationConfigComputed: vi.fn(() => ({
    locationConfig: { value: { allowedRequestLeafNode: false, reportHierarchy: false } },
  })),
  useLocationConfigMethods: vi.fn(() => ({
    locationConfigFetch: mockLocationConfigFetch,
  })),
}))

vi.mock('@/components/layouts/hierarchy-config/hierarchy-api', () => ({
  updateHierarchyConfigApi: mockUpdateHierarchyConfigApi,
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    template: '<div />',
    props: ['availableKeywords', 'moduleName', 'placement'],
    emits: ['selected', 'hide'],
  },
}))

vi.mock('@/modules/category/components/company-wise-category-mapping.vue', () => ({
  default: {
    name: 'CompanyWiseCategoryMapping',
    template: '<div />',
    props: ['value', 'moduleName', 'label', 'availableCompanyCategoryKeywords'],
    emits: ['change'],
  },
}))

vi.mock('moment', () => {
  const moment = () => ({ format: (f) => `FORMAT(${f})` })
  return { default: moment }
})

const mountDrawer = (props = {}) =>
  shallowMount(HierarchyConfigDrawer, {
    props: {
      moduleName: 'category',
      ...props,
    },
    global: {
      stubs: {
        FlotoAnchorLink: {
          name: 'FlotoAnchorLink',
          template: '<div class="stub-FlotoAnchorLink"><slot /></div>',
        },
        FlotoDrawerForm: {
          name: 'FlotoDrawerForm',
          template:
            '<div class="stub-FlotoDrawerForm"><slot /><slot name="actions" :submit="() => {}" :hide="() => {}" :processing="false" /></div>',
          props: ['open'],
          emits: ['cancel', 'submit', 'show'],
        },
      },
    },
  })

import HierarchyConfigDrawer from '../hierarchy-config-drawer.vue'
import { useCategoryConfigComputed } from '@/state/category/helpers'

const slotNames = (name, extra = '') => ({
  name,
  inheritAttrs: false,
  props: ['modelValue'],
  emits: ['update:modelValue', 'click'],
  template: `<div class="stub-${name}" ${extra}><slot name="before-input" /><slot /><slot name="after-input" /></div>`,
})
const uniq = (wrappers) => [...new Map(wrappers.map((w) => [w.element, w])).values()]
const mountFull = async (props = {}) => {
  const wrapper = mount(HierarchyConfigDrawer, {
    props: { moduleName: 'category', ...props },
    attachTo: document.body,
    global: {
      stubs: {
        FlotoAnchorLink: {
          name: 'FlotoAnchorLink',
          emits: ['click'],
          template: '<div class="anchor" @click="$emit(\'click\')"><slot /></div>',
        },
        FlotoDrawerForm: {
          name: 'FlotoDrawerForm',
          props: ['open'],
          emits: ['cancel', 'submit', 'show'],
          template:
            '<div class="drawer"><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" :processing="false" /></div>',
        },
        FlotoFormItem: slotNames('FlotoFormItem'),
        MCheckbox: {
          name: 'MCheckbox',
          props: ['checked'],
          emits: ['change'],
          template: '<label class="cb"><slot /></label>',
        },
        MTab: {
          name: 'MTab',
          props: ['activeKey'],
          emits: ['update:activeKey'],
          template: '<div class="tab"><slot /></div>',
        },
        MButton: {
          name: 'MButton',
          emits: ['click'],
          template: '<button @click="$emit(\'click\')"><slot /></button>',
        },
      },
    },
  })
  wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('show')
  await flushPromises()
  return wrapper
}

const drawer = (w) => w.findComponent({ name: 'FlotoDrawerForm' })
const items = (w) => uniq(w.findAllComponents({ name: 'FlotoFormItem' }))
const boxes = (w) => uniq(w.findAllComponents({ name: 'MCheckbox' }))
const openDrawer = async (w) => {
  vi.useFakeTimers()
  await w.find('.anchor').trigger('click')
  vi.advanceTimersByTime(300)
  vi.useRealTimers()
  await w.vm.$nextTick()
}

describe('HierarchyConfigDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    expect(mountDrawer().exists()).toBe(true)
  })

  it('drawer is closed initially', async () => {
    const wrapper = await mountFull()
    expect(drawer(wrapper).props('open')).toBe(false)
    wrapper.unmount()
  })

  it('opens the drawer after a delay when the anchor is clicked', async () => {
    vi.useFakeTimers()
    const wrapper = await mountFull()
    await wrapper.find('.anchor').trigger('click')
    expect(drawer(wrapper).props('open')).toBe(false)
    vi.advanceTimersByTime(300)
    await flushPromises()
    expect(drawer(wrapper).props('open')).toBe(true)
    wrapper.unmount()
  })

  it('cancel closes the drawer', async () => {
    const wrapper = await mountFull()
    await openDrawer(wrapper)
    drawer(wrapper).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(drawer(wrapper).props('open')).toBe(false)
    wrapper.unmount()
  })

  it('fetchCategoryConfig called on mount when moduleName is category', () => {
    mountDrawer({ moduleName: 'category' })
    expect(mockFetchCategoryConfig).toHaveBeenCalled()
  })

  it('fetchDepartmentConfig called on mount when moduleName is department', () => {
    mountDrawer({ moduleName: 'department' })
    expect(mockFetchDepartmentConfig).toHaveBeenCalled()
  })

  it('locationConfigFetch called on mount when moduleName is location', () => {
    mountDrawer({ moduleName: 'location' })
    expect(mockLocationConfigFetch).toHaveBeenCalled()
  })

  it('showing the drawer loads categoryConfig into the form for category', async () => {
    const wrapper = await mountFull({ moduleName: 'category' })
    expect(boxes(wrapper)[0].props('checked')).toBe(true)
    expect(items(wrapper)[0].props('modelValue')).toBe('REQ')
    wrapper.unmount()
  })

  it('showing the drawer populates missing modules in the prefix list', async () => {
    const wrapper = await mountFull({ moduleName: 'category' })
    const prefixes = {}
    for (const module of ['request', 'problem', 'change', 'release']) {
      wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', module)
      await flushPromises()
      prefixes[module] = items(wrapper)[0].props('modelValue')
    }
    expect(prefixes).toEqual({
      request: 'REQ',
      problem: 'PROBLEM',
      change: 'CHANGE',
      release: 'RELEASE',
    })
    wrapper.unmount()
  })

  it('showing the drawer loads departmentConfig for department', async () => {
    const wrapper = await mountFull({ moduleName: 'department' })
    const hierarchyReport = boxes(wrapper).at(-1)
    expect(hierarchyReport.props('checked')).toBe(false)
    wrapper.unmount()
  })

  it('showing the drawer loads locationConfig for location', async () => {
    const wrapper = await mountFull({ moduleName: 'location' })
    expect(boxes(wrapper)[0].props('checked')).toBe(false)
    wrapper.unmount()
  })

  it('submit calls updateHierarchyConfigApi with moduleName and formData', async () => {
    const wrapper = await mountFull({ moduleName: 'category' })
    drawer(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(mockUpdateHierarchyConfigApi).toHaveBeenCalledWith(
      'category',
      expect.objectContaining({ allowedRequestLeafNode: true })
    )
    wrapper.unmount()
  })

  it.each([
    ['category', () => mockFetchCategoryConfig],
    ['department', () => mockFetchDepartmentConfig],
    ['location', () => mockLocationConfigFetch],
  ])('submit refetches the %s config and closes the drawer', async (moduleName, getFetch) => {
    const wrapper = await mountFull({ moduleName })
    await openDrawer(wrapper)
    vi.clearAllMocks()
    drawer(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(getFetch()).toHaveBeenCalled()
    expect(drawer(wrapper).props('open')).toBe(false)
    wrapper.unmount()
  })

  describe('prefix preview', () => {
    const previewFor = async (value) => {
      const wrapper = await mountFull()
      items(wrapper)[0].vm.$emit('update:modelValue', value)
      await flushPromises()
      const preview = wrapper.text()
      wrapper.unmount()
      return preview
    }

    it('shows a plain prefix in uppercase', async () => {
      expect(await previewFor('req')).toContain('REQ')
    })

    it('shows nothing for an empty prefix', async () => {
      expect(await previewFor('')).not.toMatch(/REQ|FORMAT/)
    })

    it('resolves moment keywords in prefix', async () => {
      expect(await previewFor('{#YYYY#}')).toContain('FORMAT(YYYY)')
    })

    it('corrects #M# to #MM# and #D# to #DD#', async () => {
      const text = await previewFor('{#M#}{#D#}')
      expect(text).toContain('FORMAT(MM)')
      expect(text).toContain('FORMAT(DD)')
    })
  })

  it('shows request and problem leaf-node options when licensed', async () => {
    const wrapper = await mountFull()
    expect(wrapper.text()).toContain('request_leaf_node')
    expect(wrapper.text()).toContain('problem_leaf_node')
    wrapper.unmount()
  })

  it('shows the module prefix fields for category after the drawer is shown', async () => {
    const wrapper = await mountFull({ moduleName: 'category' })
    expect(items(wrapper)).toHaveLength(3)
    wrapper.unmount()
  })

  it('shows no module prefix fields for department', async () => {
    const wrapper = await mountFull({ moduleName: 'department' })
    expect(items(wrapper)).toHaveLength(0)
    wrapper.unmount()
  })

  it('renders every licensed checkbox and toggles form data through change', async () => {
    const wrapper = await mountFull()
    expect(boxes(wrapper)).toHaveLength(6)
    boxes(wrapper).forEach((box, i) => box.vm.$emit('change', i % 2 === 0))
    await flushPromises()
    boxes(wrapper).forEach((box, i) => expect(box.props('checked')).toBe(i % 2 === 0))
    drawer(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(mockUpdateHierarchyConfigApi).toHaveBeenCalledWith(
      'category',
      expect.objectContaining({
        allowedRequestLeafNode: true,
        allowedProblemLeafNode: false,
        allowedChangeLeafNode: true,
        allowedReleaseLeafNode: false,
        allowedAssetLeafNode: true,
        reportHierarchy: false,
      })
    )
    wrapper.unmount()
  })

  it('shows the per-module prefix fields and switches modules via the tab', async () => {
    const wrapper = await mountFull()
    expect(items(wrapper)).toHaveLength(3)
    expect(wrapper.text()).toContain('preview')
    expect(wrapper.text()).toContain('REQ')
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'problem')
    await flushPromises()
    expect(wrapper.text()).toContain('PROBLEM')
    expect(wrapper.text()).not.toContain('REQ')
    wrapper.unmount()
  })

  it('updates prefix, starting number and padding through form item models', async () => {
    const wrapper = await mountFull()
    items(wrapper)[0].vm.$emit('update:modelValue', 'ABC')
    items(wrapper)[1].vm.$emit('update:modelValue', 2000)
    items(wrapper)[2].vm.$emit('update:modelValue', 5)
    await flushPromises()
    expect(items(wrapper).map((item) => item.props('modelValue'))).toEqual(['ABC', 2000, 5])
    wrapper.unmount()
  })

  it('hides the leaf checkboxes and prefix section for non-category modules', async () => {
    const wrapper = await mountFull({ moduleName: 'department' })
    expect(boxes(wrapper)).toHaveLength(5)
    expect(items(wrapper)).toHaveLength(0)
    wrapper.unmount()
  })

  it('opens via the anchor click after the delay and closes on cancel', async () => {
    const wrapper = await mountFull()
    await openDrawer(wrapper)
    expect(drawer(wrapper).props('open')).toBe(true)
    drawer(wrapper).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(drawer(wrapper).props('open')).toBe(false)
    wrapper.unmount()
  })

  it('submit action buttons submit and cancel the form', async () => {
    const wrapper = await mountFull()
    const [updateBtn, cancelBtn] = wrapper.findAll('button')
    await updateBtn.trigger('click')
    await flushPromises()
    expect(mockUpdateHierarchyConfigApi).toHaveBeenCalledWith(
      'category',
      expect.objectContaining({ categoryPrefixList: expect.any(Array) })
    )
    await openDrawer(wrapper)
    expect(drawer(wrapper).props('open')).toBe(true)
    await cancelBtn.trigger('click')
    expect(drawer(wrapper).props('open')).toBe(false)
    wrapper.unmount()
  })

  it('syncs company wise prefix to both the module entry and the legacy field', async () => {
    const wrapper = await mountFull()
    const mapping = wrapper.findComponent({ name: 'CompanyWiseCategoryMapping' })
    mapping.vm.$emit('change', [{ companyId: 1 }])
    await flushPromises()
    expect(mapping.props('value')).toEqual([{ companyId: 1 }])
    drawer(wrapper).vm.$emit('submit')
    await flushPromises()
    const [, payload] = mockUpdateHierarchyConfigApi.mock.calls[0]
    expect(payload.companyWisePrefix).toEqual([{ companyId: 1 }])
    expect(payload.categoryPrefixList[0].companyWisePrefix).toEqual([{ companyId: 1 }])
    wrapper.unmount()
  })

  it('inserts a selected keyword into the prefix input at the cursor', async () => {
    vi.useFakeTimers()
    const wrapper = await mountFull()
    const holder = document.createElement('div')
    holder.id = 'content'
    const input = document.createElement('input')
    input.value = 'ABCD'
    holder.appendChild(input)
    document.body.appendChild(holder)
    input.focus()
    input.setSelectionRange(2, 2)
    wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('selected', { keyword: '{#YY#}' })
    await wrapper.vm.$nextTick()
    expect(items(wrapper)[0].props('modelValue')).toBe('AB{#YY#}CD')
    vi.runAllTimers()
    expect(document.activeElement).toBe(input)
    wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('hide')
    expect(document.activeElement).toBe(input)
    vi.useRealTimers()
    holder.remove()
    wrapper.unmount()
  })

  it('ignores keyword insertion and hide when the input is absent', async () => {
    const wrapper = await mountFull()
    const before = items(wrapper)[0].props('modelValue')
    wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('selected', { keyword: 'X' })
    wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('hide')
    await wrapper.vm.$nextTick()
    expect(items(wrapper)[0].props('modelValue')).toBe(before)
    wrapper.unmount()
  })

  it('builds validation rules from prefix length and edited numbers', async () => {
    const wrapper = await mountFull()
    const rules = (index) => items(wrapper)[index].vm.$attrs.rules
    items(wrapper)[0].vm.$emit('update:modelValue', 'A')
    await flushPromises()
    expect(rules(0)).toMatchObject({ required: true, min_value: 2 })
    items(wrapper)[0].vm.$emit('update:modelValue', 'A'.repeat(30))
    await flushPromises()
    expect(rules(0).max_value).toBe(24)
    expect(rules(0).min_value).toBeUndefined()
    expect(rules(2)).toEqual({ min_value: 1, max_value: 14 })
    expect(rules(1)).toEqual({})
    items(wrapper)[1].vm.$emit('update:modelValue', 10)
    await flushPromises()
    expect(rules(1).min_value).toBe(51)
    items(wrapper)[1].vm.$emit('update:modelValue', 0)
    await flushPromises()
    expect(rules(1).nonzero).toBe(true)
    wrapper.unmount()
  })

  it('builds the default prefix list when the saved category config has none', async () => {
    useCategoryConfigComputed.mockReturnValueOnce({
      categoryConfig: { value: { allowedRequestLeafNode: true } },
    })
    const wrapper = await mountFull()
    expect(items(wrapper)[0].props('modelValue')).toBe('REQUEST')
    wrapper.unmount()
  })

  it('ignores an empty keyword placeholder in the prefix preview', async () => {
    const wrapper = await mountFull()
    items(wrapper)[0].vm.$emit('update:modelValue', 'AB{##}')
    await flushPromises()
    expect(wrapper.text()).toContain('AB')
    wrapper.unmount()
  })

  // moduleConfigItems is not rendered by the template, so only direct access reaches it.
  it('lists leaf node config items by license and module', () => {
    const wrapper = mountDrawer()
    expect(wrapper.vm.$.setupState.moduleConfigItems.map((x) => x.name)).toEqual([
      'request',
      'problem',
      'change',
      'release',
      'asset',
    ])
    const dept = mountDrawer({ moduleName: 'department' })
    expect(dept.vm.$.setupState.moduleConfigItems.map((x) => x.name)).not.toContain('asset')
  })
})
