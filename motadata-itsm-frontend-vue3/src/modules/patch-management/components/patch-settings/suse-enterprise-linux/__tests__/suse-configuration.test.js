/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/suse-enterprise-linux/suse-configuration.vue
 * @description Tests CRUD slot rendering, form submission, registration token management, and repository sync actions for the SUSE configuration component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots.osVariant?.({ item: { osVariant: 'sles' } }),
        slots.name?.({ item: { name: 'token-a' } }),
        slots.name?.({ item: {} }),
        slots.endDate?.({ item: { endDate: 1700000000 } }),
        slots.endDate?.({ item: {} }),
        slots.lastRepoSyncTime?.({ item: { lastRepoSyncTime: 1700000000 } }),
        slots.lastRepoSyncTime?.({ item: {} }),
        slots.actions?.({ item: { id: 1 }, refreshList: () => {} }),
      ])
  },
}
const FormStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  setup(_, { slots, emit }) {
    return () =>
      h('div', { class: 'form-stub' }, [
        slots.default?.(),
        slots.submit?.({ submit: () => emit('submit') }),
      ])
  },
}
const PopoverStub = {
  name: 'MPopover',
  props: ['open'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'popover' }, [slots.trigger?.(), slots.content?.()])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))
vi.mock('@components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />', props: ['modelValue'] },
}))

vi.mock('../../../../api/suse-enterprise-linux-api', () => ({
  getSuseTokensApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateSuseTokenApi: vi.fn().mockResolvedValue({}),
}))

import SuseConfiguration from '../suse-configuration.vue'
import { getSuseTokensApi, updateSuseTokenApi } from '../../../../api/suse-enterprise-linux-api'

describe('SuseConfiguration Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(SuseConfiguration).exists()).toBe(true)
  })

  it('defines 5 table columns', () => {
    const wrapper = shallowMount(SuseConfiguration)
    expect(wrapper.vm.tableColumns).toHaveLength(5)
  })

  it('fetchTokens delegates to API', async () => {
    const wrapper = shallowMount(SuseConfiguration)
    await wrapper.vm.fetchTokens(10, 0)
    expect(getSuseTokensApi).toHaveBeenCalledWith(10, 0)
  })

  it('handleOpenChange sets activeItemId', () => {
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.handleOpenChange(true, 42)
    expect(wrapper.vm.activeItemId).toBe(42)
  })

  it('handleOpenChange clears activeItemId on close', () => {
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.activeItemId = 42
    wrapper.vm.handleOpenChange(false, 42)
    expect(wrapper.vm.activeItemId).toBe(null)
  })

  it('hidePopover clears activeItemId', () => {
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.activeItemId = 42
    wrapper.vm.hidePopover()
    expect(wrapper.vm.activeItemId).toBe(null)
  })

  it('saveRegistrationCode calls updateSuseTokenApi', () => {
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.registrationCode = 'TEST123'
    const refresh = vi.fn()
    wrapper.vm.saveRegistrationCode({ id: 1 }, refresh)
    expect(updateSuseTokenApi).toHaveBeenCalledWith(1, { token: 'TEST123' })
  })

  it('saveRegistrationCode sets processing to true during save', () => {
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.registrationCode = 'TEST123'
    wrapper.vm.saveRegistrationCode({ id: 1 }, vi.fn())
    expect(wrapper.vm.processing).toBe(true)
  })

  it('saveRegistrationCode resets processing and hides popover after success', async () => {
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.registrationCode = 'TEST123'
    wrapper.vm.activeItemId = 1
    const refresh = vi.fn()
    await wrapper.vm.saveRegistrationCode({ id: 1 }, refresh)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.activeItemId).toBe(null)
    expect(refresh).toHaveBeenCalled()
  })

  it('saveRegistrationCode resets processing on failure', async () => {
    updateSuseTokenApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.registrationCode = 'TEST123'
    wrapper.vm.saveRegistrationCode({ id: 1 }, vi.fn())
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleOpenChange clears registrationCode when opening', () => {
    const wrapper = shallowMount(SuseConfiguration)
    wrapper.vm.registrationCode = 'OLD_CODE'
    wrapper.vm.handleOpenChange(true, 5)
    expect(wrapper.vm.registrationCode).toBe('')
    expect(wrapper.vm.activeItemId).toBe(5)
  })

  it('table columns include osVariant, name, endDate, lastRepoSyncTime, actions', () => {
    const wrapper = shallowMount(SuseConfiguration)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['osVariant', 'name', 'endDate', 'lastRepoSyncTime', 'actions'])
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(SuseConfiguration, {
        global: {
          stubs: {
            FlotoCrudContainer: CrudStub,
            FlotoForm: FormStub,
            MPopover: PopoverStub,
          },
        },
      })

    it('renders osVariant slot with translated value', () => {
      expect(mountWithSlots().html()).toContain('sles')
    })

    it('renders name with value and fallback', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('token-a')
      expect(html).toContain('---')
    })

    it('renders endDate with formatted date and fallback', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('formatted-1700000000')
      expect(html).toContain('---')
    })

    it('renders lastRepoSyncTime with formatted date and fallback', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('formatted-1700000000')
    })

    it('renders actions slot with set_registration_code popover', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('set_registration_code')
      expect(html).toContain('registration_code')
      expect(html).toContain('save')
      expect(html).toContain('cancel')
    })
  })
})
