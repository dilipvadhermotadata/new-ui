import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k) => k }),
}))

const mockCreateDepartmentApi = vi.fn().mockResolvedValue({ id: 10, name: 'New Dept' })
const mockUpdateDepartmentApi = vi.fn().mockResolvedValue({ id: 1, name: 'Updated Dept' })

vi.mock('../../department-api', () => ({
  createDepartmentApi: (...a) => mockCreateDepartmentApi(...a),
  updateDepartmentApi: (...a) => mockUpdateDepartmentApi(...a),
}))

import DepartmentDrawer from '../department-drawer.vue'

function mount(props = {}) {
  return shallowMount(DepartmentDrawer, {
    props: { open: true, defaultValue: {}, ...props },
  })
}

describe('DepartmentDrawer component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('initializes department from defaultValue prop', () => {
    const wrapper = mount({ defaultValue: { id: 1, name: 'Dept A' } })
    expect(wrapper.vm.department.name).toBe('Dept A')
  })

  it('updates department when defaultValue prop changes', async () => {
    const wrapper = mount({ defaultValue: { id: 1, name: 'Dept A' } })
    await wrapper.setProps({ defaultValue: { id: 2, name: 'Dept B' } })
    expect(wrapper.vm.department.name).toBe('Dept B')
  })

  it('calls createDepartmentApi for new department on submit', async () => {
    const wrapper = mount({ defaultValue: { name: 'New' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockCreateDepartmentApi).toHaveBeenCalledWith({ name: 'New' })
  })

  it('calls updateDepartmentApi for existing department on submit', async () => {
    const wrapper = mount({ defaultValue: { id: 5, name: 'Existing' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateDepartmentApi).toHaveBeenCalledWith({ id: 5, name: 'Existing' })
  })

  it('passes parentId when parent prop is set', async () => {
    const wrapper = mount({ defaultValue: { name: 'Sub' }, parent: { id: 99, name: 'Parent' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockCreateDepartmentApi).toHaveBeenCalledWith(
      expect.objectContaining({ parentId: 99 })
    )
  })

  it('emits add event after create', async () => {
    const wrapper = mount({ defaultValue: { name: 'New' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('add')).toBeTruthy()
  })

  it('emits hide after successful submit', async () => {
    const wrapper = mount({ defaultValue: { name: 'New' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('emits update event (not add) when updating existing department', async () => {
    const wrapper = mount({ defaultValue: { id: 5, name: 'Existing' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('add')).toBeFalsy()
  })

  it('processing is true during submit', () => {
    const wrapper = mount({ defaultValue: { name: 'X' } })
    wrapper.vm.onSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('processing is false after successful submit', async () => {
    const wrapper = mount({ defaultValue: { name: 'X' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('resets department to defaultValue after submit', async () => {
    const defaultValue = { name: 'Default' }
    const wrapper = mount({ defaultValue })
    wrapper.vm.department.name = 'Changed'
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.department.name).toBe('Default')
  })

  it('passes parent object as second emit arg on add', async () => {
    const parent = { id: 99, name: 'Parent' }
    const wrapper = mount({ defaultValue: { name: 'Child' }, parent })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('add')[0][1]).toEqual(parent)
  })

  it('passes parent object as second emit arg on update', async () => {
    const parent = { id: 99 }
    const wrapper = mount({ defaultValue: { id: 5, name: 'X' }, parent })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('update')[0][1]).toEqual(parent)
  })

  it('does not include parentId when parent prop is not set', async () => {
    const wrapper = mount({ defaultValue: { name: 'NoParent' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    const callArg = mockCreateDepartmentApi.mock.calls[0][0]
    expect(callArg.parentId).toBeUndefined()
  })

  it('open prop defaults to false', () => {
    const wrapper = mount({ open: undefined })
    expect(wrapper.props('open')).toBe(false)
  })

  it('open prop accepts true', () => {
    expect(mount({ open: true }).props('open')).toBe(true)
  })

  it('parent prop defaults to undefined', () => {
    expect(mount().props('parent')).toBeUndefined()
  })

  it('defaultValue prop defaults to empty object', () => {
    const wrapper = shallowMount(DepartmentDrawer, { props: { open: false } })
    expect(wrapper.props('defaultValue')).toEqual({})
  })
})
