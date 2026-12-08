import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const authUser = vi.hoisted(() => ({ current: null }))
const mspEnabled = vi.hoisted(() => ({ current: null }))
const mockInitUserGroups = vi.hoisted(() => vi.fn().mockResolvedValue())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  authUser.current = ref({ id: 1, scope: 'global_access', groups: [4, 5] })
  return { useAuthComputed: () => ({ user: authUser.current }) }
})
vi.mock('@state/msp-config/helpers', async () => {
  const { ref } = await import('vue')
  mspEnabled.current = ref(false)
  return { useMspConfigComputed: () => ({ enableMsp: mspEnabled.current }) }
})
vi.mock('@state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mockInitUserGroups }),
}))
vi.mock('@constants', () => ({ default: { PROJECT: 'project' } }))
vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="company-picker" />',
  },
}))

import CalendarFilter from '../components/calendar-filter.vue'

const MODULES = [
  { key: 'request', text: 'Request' },
  { key: 'project', text: 'Project' },
]

const stubs = {
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    setup(props, { emit }) {
      return { submit: () => emit('submit') }
    },
    template: '<form><slot /><slot name="submit" /></form>',
  },
  FlotoFormItem: { name: 'FlotoFormItem', props: ['label'], template: '<div><slot /></div>' },
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MButton: { name: 'MButton', template: '<button class="apply-btn"><slot /></button>' },
  FlotoDropdownPicker: {
    name: 'FlotoDropdownPicker',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    template: '<div class="module-picker" />',
  },
  FlotoTechnicianGroupPicker: {
    name: 'FlotoTechnicianGroupPicker',
    props: ['modelValue', 'visibleOptionsKeys'],
    emits: ['update:modelValue'],
    template: '<div class="group-picker" />',
  },
  FlotoTechnicianPicker: {
    name: 'FlotoTechnicianPicker',
    props: ['modelValue', 'groupId'],
    emits: ['update:modelValue'],
    template: '<div class="tech-picker" />',
  },
}

const mountFilter = (value = { moduleName: 'request', groupId: 0, technicianId: 0 }) =>
  mount(CalendarFilter, {
    props: { value, availableModules: MODULES },
    global: { stubs },
  })

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  authUser.current.value = { id: 1, scope: 'global_access', groups: [4, 5] }
  mspEnabled.current.value = false
})

describe('CalendarFilter — fields', () => {
  it('loads the user groups on mount', () => {
    mountFilter()
    expect(mockInitUserGroups).toHaveBeenCalled()
  })

  it('offers the available modules in the module picker', () => {
    const wrapper = mountFilter()
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('options')).toEqual(MODULES)
  })

  it('hides the module picker when no modules are available', () => {
    const wrapper = mount(CalendarFilter, {
      props: { value: { moduleName: 'request' }, availableModules: [] },
      global: { stubs },
    })
    expect(wrapper.find('.module-picker').exists()).toBe(false)
  })

  it('shows the group and technician pickers for an unrestricted user', () => {
    const wrapper = mountFilter()
    expect(wrapper.find('.group-picker').exists()).toBe(true)
    expect(wrapper.find('.tech-picker').exists()).toBe(true)
  })

  it('hides both pickers for a restricted user', () => {
    authUser.current.value = { id: 1, scope: 'restricted' }
    const wrapper = mountFilter()
    expect(wrapper.find('.group-picker').exists()).toBe(false)
    expect(wrapper.find('.tech-picker').exists()).toBe(false)
  })

  it('drops the group picker for the project module, which has no groups', () => {
    const wrapper = mountFilter({ moduleName: 'project', groupId: 0, technicianId: 0 })
    expect(wrapper.find('.group-picker').exists()).toBe(false)
    expect(wrapper.find('.tech-picker').exists()).toBe(true)
  })

  it('limits group options to the user own groups under group access', () => {
    authUser.current.value = { id: 1, scope: 'group_access', groups: [4, 5] }
    const wrapper = mountFilter()
    expect(
      wrapper.findComponent({ name: 'FlotoTechnicianGroupPicker' }).props('visibleOptionsKeys')
    ).toEqual([4, 5])
  })

  it('leaves group options unrestricted for global access', () => {
    const wrapper = mountFilter()
    expect(
      wrapper.findComponent({ name: 'FlotoTechnicianGroupPicker' }).props('visibleOptionsKeys')
    ).toBeUndefined()
  })

  it('scopes the technician picker to the selected group', async () => {
    const wrapper = mountFilter({ moduleName: 'request', groupId: 8, technicianId: 0 })
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('groupId')).toBe(8)
  })

  // BUG: `const enableMsp = computed(() => enableMspComputed)` returns the ref
  // itself rather than its value, so `v-if="enableMsp"` sees a truthy Ref and
  // the company picker renders even with MSP off. Pinned as-is so the fix
  // (`computed(() => enableMspComputed.value)`) turns this test red on purpose.
  it('renders the company picker regardless of the msp flag', async () => {
    const wrapper = mountFilter()
    expect(wrapper.find('.company-picker').exists()).toBe(true)
    mspEnabled.current.value = true
    await nextTick()
    expect(wrapper.find('.company-picker').exists()).toBe(true)
  })
})

describe('CalendarFilter — field write-back', () => {
  const edit = async (wrapper, name, value) => {
    await wrapper.findComponent({ name }).vm.$emit('update:modelValue', value)
  }

  it('records the chosen module', async () => {
    const wrapper = mountFilter()
    await edit(wrapper, 'FlotoDropdownPicker', 'project')
    expect(wrapper.vm.$.setupState.data.moduleName).toBe('project')
  })

  it('records the chosen group', async () => {
    const wrapper = mountFilter()
    await edit(wrapper, 'FlotoTechnicianGroupPicker', 6)
    expect(wrapper.vm.$.setupState.data.groupId).toBe(6)
  })

  it('records the chosen technician', async () => {
    const wrapper = mountFilter()
    await edit(wrapper, 'FlotoTechnicianPicker', 11)
    expect(wrapper.vm.$.setupState.data.technicianId).toBe(11)
  })

  it('records the chosen company', async () => {
    const wrapper = mountFilter()
    await edit(wrapper, 'CompanyPicker', 2)
    expect(wrapper.vm.$.setupState.data.companyId).toBe(2)
  })

  it('emits every edited field together on apply', async () => {
    const wrapper = mountFilter()
    await edit(wrapper, 'FlotoDropdownPicker', 'request')
    await edit(wrapper, 'FlotoTechnicianGroupPicker', 6)
    await edit(wrapper, 'FlotoTechnicianPicker', 11)
    await wrapper.find('.apply-btn').trigger('click')
    expect(wrapper.emitted('change')[0][0]).toMatchObject({
      moduleName: 'request',
      groupId: 6,
      technicianId: 11,
    })
  })
})

describe('CalendarFilter — applying changes', () => {
  it('emits the current selection on apply', async () => {
    const wrapper = mountFilter()
    await wrapper.find('.apply-btn').trigger('click')
    const payload = { moduleName: 'request', groupId: 0, technicianId: 0 }
    expect(wrapper.emitted('update:value')[0]).toEqual([payload])
    expect(wrapper.emitted('change')[0]).toEqual([payload])
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('emits the edited selection, not the original prop', async () => {
    const wrapper = mountFilter()
    wrapper.vm.$.setupState.data = { moduleName: 'project', groupId: 3, technicianId: 9 }
    await wrapper.find('.apply-btn').trigger('click')
    expect(wrapper.emitted('change')[0][0]).toEqual({
      moduleName: 'project',
      groupId: 3,
      technicianId: 9,
    })
  })

  it('emits a copy so later edits do not mutate what was emitted', async () => {
    const wrapper = mountFilter()
    await wrapper.find('.apply-btn').trigger('click')
    const emitted = wrapper.emitted('change')[0][0]
    wrapper.vm.$.setupState.data.groupId = 99
    expect(emitted.groupId).toBe(0)
  })

  it('applies on form submit as well as the button', async () => {
    const wrapper = mountFilter()
    await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('submits the form through submitForm', async () => {
    const wrapper = mountFilter()
    wrapper.vm.$.setupState.submitForm()
    await nextTick()
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('re-seeds the local copy when the value prop changes', async () => {
    const wrapper = mountFilter()
    await wrapper.setProps({ value: { moduleName: 'project', groupId: 2, technicianId: 4 } })
    expect(wrapper.vm.$.setupState.data).toEqual({
      moduleName: 'project',
      groupId: 2,
      technicianId: 4,
    })
  })
})
