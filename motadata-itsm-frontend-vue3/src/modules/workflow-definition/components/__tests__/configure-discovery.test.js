import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetTenantPrefrencesApi = vi.fn()
const mockUpdateTenantPrefrencesApi = vi.fn()
vi.mock('../../../organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...args) => mockGetTenantPrefrencesApi(...args),
  updateTenantPrefrencesApi: (...args) => mockUpdateTenantPrefrencesApi(...args),
}))

const mockFetchTenantPrefrences = vi.fn()
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: mockFetchTenantPrefrences }),
}))

const mockFetchCiTypes = vi.fn()
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes: mockFetchCiTypes }),
}))

vi.mock('../../../asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    server: 'server',
    desktops: 'desktops',
    laptops: 'laptops',
    chromebook_laptop: 'chromebook_laptop',
  },
}))

vi.mock('@/components/comfirm-switch.vue', () => ({
  default: {
    name: 'ConfirmSwitch',
    template: '<div class="confirm-switch" />',
    props: ['modelValue', 'confirm', 'size'],
  },
}))

import ConfigureDiscovery from '../configure-discovery.vue'

describe('ConfigureDiscovery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockGetTenantPrefrencesApi.mockResolvedValue({
      fetchProcessForCITypeIds: [1],
      fetchRunningProcessNameList: ['chrome'],
    })
    mockUpdateTenantPrefrencesApi.mockResolvedValue({
      fetchProcessForCITypeIds: [2],
      fetchRunningProcessNameList: ['node'],
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountComponent = () => shallowMount(ConfigureDiscovery)

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls fetchCiTypes on mount', () => {
    mountComponent()
    expect(mockFetchCiTypes).toHaveBeenCalled()
  })

  it('isDrawerOpen starts as false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('trigger opens drawer after 400ms timeout', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(state.isDrawerOpen).toBe(true)
  })

  it('cancelAction closes the drawer', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('opening drawer fetches tenant preferences via trigger', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.trigger()
    vi.advanceTimersByTime(400)
    await nextTick()
    await flushPromises()
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
    expect(state.formData.fetchProcessForCITypeIds).toEqual([1])
  })

  it('handleSubmit calls updateTenantPrefrencesApi and then fetchTenantPreferences', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    // open drawer via trigger so reactive watch fires
    state.trigger()
    vi.advanceTimersByTime(400)
    await nextTick()
    await flushPromises()
    state.handleSubmit()
    await flushPromises()
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
      expect.objectContaining({ fetchProcessForCITypeIds: [1] }),
      'discovery_pattern'
    )
    expect(mockFetchTenantPrefrences).toHaveBeenCalled()
  })

  it('handleSubmit sets processing=true then false and closes drawer', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.trigger()
    vi.advanceTimersByTime(400)
    await nextTick()
    state.handleSubmit()
    expect(state.processing).toBe(true)
    await flushPromises()
    expect(state.processing).toBe(false)
    expect(state.isDrawerOpen).toBe(false)
  })
})

/**
 * The global Floto and M component stubs render only the default slot, so
 * everything inside
 * FlotoDrawerForm (the two conditional rows and the actions slot) never executes.
 * These mount with local stubs that render the named slots.
 */
describe('ConfigureDiscovery drawer contents', () => {
  const submit = vi.fn()
  const hide = vi.fn()

  const stubs = {
    FlotoAnchorLink: {
      props: ['ariaLabel'],
      emits: ['click'],
      template: '<div class="anchor"><slot /></div>',
    },
    MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
    FlotoDrawerForm: {
      name: 'FlotoDrawerForm',
      props: ['open'],
      emits: ['submit', 'cancel'],
      template: `
        <div class="drawer">
          <div class="dh"><slot name="header" /></div>
          <slot />
          <div class="da"><slot name="actions" :submit="submit" :hide="hide" /></div>
        </div>
      `,
      setup: () => ({ submit, hide }),
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: ['label', 'rules', 'modelValue', 'id'],
      template: '<div class="fi"><slot /></div>',
    },
    ConfirmSwitch: {
      name: 'ConfirmSwitch',
      props: ['modelValue', 'confirm', 'size'],
      emits: ['update:modelValue'],
      template: '<div class="cs"><slot name="message" /></div>',
    },
    FlotoCITypePicker: {
      name: 'FlotoCITypePicker',
      props: {
        modelValue: { type: Array, default: () => [] },
        availableCiType: { type: Array, default: () => [] },
        excludedChildrenAssetType: { type: String, default: '' },
        multiple: { type: Boolean, default: false },
        asInput: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="ci" />',
    },
    FlotoTagsPicker: {
      name: 'FlotoTagsPicker',
      props: ['modelValue', 'title'],
      emits: ['update:modelValue'],
      template: '<div class="tags" />',
    },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
    MButton: {
      name: 'MButton',
      props: ['loading', 'variant', 'shape', 'shadow'],
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MIcon: { template: '<i />' },
  }

  function mountDrawer(formData = {}) {
    const wrapper = shallowMount(ConfigureDiscovery, { global: { stubs } })
    Object.assign(wrapper.vm.$.setupState.formData, formData)
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetTenantPrefrencesApi.mockResolvedValue({})
    mockUpdateTenantPrefrencesApi.mockResolvedValue({})
  })

  it('labels the drawer header with the discovery setting key', () => {
    expect(mountDrawer().find('.dh').text()).toBe('discovery_setting')
  })

  it('passes the open state down to the drawer', async () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)

    wrapper.vm.$.setupState.isDrawerOpen = true
    await nextTick()

    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
  })

  it('closes the drawer when it emits cancel', async () => {
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.isDrawerOpen = true
    await nextTick()

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')

    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('asks the user to confirm only when the running-process switch is currently off', async () => {
    const wrapper = mountDrawer({ shouldFetchRunningProcess: false })
    await nextTick()
    expect(wrapper.findComponent({ name: 'ConfirmSwitch' }).props('confirm')).toBe(true)

    wrapper.vm.$.setupState.formData.shouldFetchRunningProcess = true
    await nextTick()

    expect(wrapper.findComponent({ name: 'ConfirmSwitch' }).props('confirm')).toBe(false)
  })

  it('renders the warning message slot inside the confirm switch', () => {
    expect(mountDrawer().find('.cs').text()).toBe('discovery_running_process_warning')
  })

  it('hides the CI type and keyword rows while running-process fetching is off', () => {
    const wrapper = mountDrawer({ shouldFetchRunningProcess: false })
    expect(wrapper.findComponent({ name: 'FlotoCITypePicker' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoTagsPicker' }).exists()).toBe(false)
  })

  it('reveals the CI type and keyword rows once running-process fetching is on', async () => {
    const wrapper = mountDrawer({ shouldFetchRunningProcess: true })
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoCITypePicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoTagsPicker' }).exists()).toBe(true)
  })

  it('updates shouldFetchRunningProcess from the switch v-model', async () => {
    const wrapper = mountDrawer({ shouldFetchRunningProcess: false })
    await nextTick()

    await wrapper.findComponent({ name: 'ConfirmSwitch' }).vm.$emit('update:modelValue', true)

    expect(wrapper.vm.$.setupState.formData.shouldFetchRunningProcess).toBe(true)
  })

  it('updates fetchProcessForCITypeIds from the CI type picker v-model', async () => {
    const wrapper = mountDrawer({ shouldFetchRunningProcess: true })
    await nextTick()

    await wrapper.findComponent({ name: 'FlotoCITypePicker' }).vm.$emit('update:modelValue', [4, 5])

    expect(wrapper.vm.$.setupState.formData.fetchProcessForCITypeIds).toEqual([4, 5])
  })

  it('updates fetchRunningProcessNameList from the tags picker v-model', async () => {
    const wrapper = mountDrawer({ shouldFetchRunningProcess: true })
    await nextTick()

    await wrapper
      .findComponent({ name: 'FlotoTagsPicker' })
      .vm.$emit('update:modelValue', ['nginx'])

    expect(wrapper.vm.$.setupState.formData.fetchRunningProcessNameList).toEqual(['nginx'])
  })

  it('requires a non-empty CI type selection', async () => {
    const wrapper = mountDrawer({
      shouldFetchRunningProcess: true,
      fetchProcessForCITypeIds: [9],
    })
    await nextTick()

    const item = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.props('rules') === 'required|nonzero')
    expect(item).toBeDefined()
    expect(item.props('modelValue')).toEqual([9])
  })

  it('restricts the CI type picker to server, desktop and laptop types', async () => {
    const wrapper = mountDrawer({ shouldFetchRunningProcess: true })
    await nextTick()

    const picker = wrapper.findComponent({ name: 'FlotoCITypePicker' })
    expect(picker.props('availableCiType')).toEqual(['server', 'desktops', 'laptops'])
    expect(picker.props('excludedChildrenAssetType')).toBe('chromebook_laptop')
    expect(picker.props('multiple')).toBe(true)
  })

  it('submits from the save button and shows its processing state', async () => {
    const wrapper = mountDrawer()
    const saveBtn = wrapper.find('#save-btn')

    await saveBtn.trigger('click')
    expect(submit).toHaveBeenCalled()

    wrapper.vm.$.setupState.processing = true
    await nextTick()
    expect(wrapper.findComponent('#save-btn').props('loading')).toBe(true)
  })

  it('hides the drawer from the cancel button', async () => {
    const wrapper = mountDrawer()

    await wrapper.find('#cancel-btn').trigger('click')

    expect(hide).toHaveBeenCalled()
  })

  it('saves when the drawer form emits submit', async () => {
    const wrapper = mountDrawer()

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
      expect.any(Object),
      'discovery_pattern'
    )
  })
})
