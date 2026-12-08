import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockCollect = vi.fn(() => ({ groups: [], operators: [] }))
const mockGroupType = { value: 'technician' }
const mockGroupId = { value: undefined }
const mockErrorNotification = vi.hoisted(() => vi.fn())
const mockGetModuleRoute = vi.fn(() => ({ name: 'admin.user-groups.' }))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { groupType: mockGroupType.value },
  }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockErrorNotification }),
}))

const mockGetSupportDataApi = vi.fn().mockResolvedValue({ qualifications: [] })
const mockGroupsPreviewApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../user-groups-api', () => ({
  getSupportDataApi: (...args) => mockGetSupportDataApi(...args),
  groupsPreviewApi: (...args) => mockGroupsPreviewApi(...args),
}))

const mockGetUsersApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
}))

vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => ({ ...u, option: true })),
}))

vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div class="stub-QualificationList" />',
    props: ['modelValue', 'moduleName', 'operators', 'qualificationOptions'],
    expose: ['collectQualifications'],
    setup() {
      return { collectQualifications: mockCollect }
    },
  },
}))

vi.mock('@/components/item-selection-list/user-list.vue', () => ({
  default: {
    name: 'UserList',
    template: '<div class="stub-UserList" />',
    props: ['type', 'fetchFn'],
  },
}))

import UserGroupForm from '../user-group-form.vue'

const makeDefaultValue = (overrides = {}) => ({
  name: '',
  description: '',
  users: [],
  qualifications: { groups: [], operators: [] },
  ...overrides,
})

describe('components/user-group-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGroupType.value = 'technician'
    mockGroupId.value = undefined
  })

  const mount = (type = 'technician', defaultValue = makeDefaultValue()) =>
    shallowMount(UserGroupForm, {
      props: { defaultValue, type, processing: false },
    })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoForm wrapper when not loading', () => {
    const wrapper = mount('technician')
    expect(wrapper.find('.stub-FlotoForm').exists()).toBe(true)
  })

  it('emits submit with group data when handleSubmit is called', () => {
    const wrapper = mount('technician', makeDefaultValue({ name: 'Dev Team', users: [1, 2] }))
    wrapper.vm.$.setupState.handleSubmit()
    const emitted = wrapper.emitted('submit')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toMatchObject({ name: 'Dev Team', users: [1, 2] })
  })

  it('passes processing prop to form submit button state', () => {
    const wrapper = shallowMount(UserGroupForm, {
      props: { defaultValue: makeDefaultValue(), type: 'technician', processing: true },
    })
    expect(wrapper.props('processing')).toBe(true)
  })

  // ── technician type ────────────────────────────────────────
  it('calls getUsersApi with onlyCxoUser filter for technician type', async () => {
    mount('technician')
    await vi.waitFor(() => mockGetUsersApi.mock.calls.length > 0)
    expect(mockGetUsersApi).toHaveBeenCalledWith(
      'technician',
      expect.objectContaining({ onlyCxoUser: true }),
      expect.any(Object),
      undefined,
      undefined
    )
  })

  it('does NOT call getSupportDataApi for technician type', () => {
    mount('technician')
    expect(mockGetSupportDataApi).not.toHaveBeenCalled()
  })

  it('populates cxoUsers from getUsersApi response', async () => {
    const { transformTechnicianPickerOptions } = await import('@/data/user')
    mockGetUsersApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'CXO User' }] })
    const wrapper = mount('technician')
    await vi.waitFor(() => wrapper.vm.$.setupState.cxoUsers.length > 0)
    expect(transformTechnicianPickerOptions).toHaveBeenCalledTimes(1)
    expect(transformTechnicianPickerOptions.mock.calls[0][0]).toEqual({ id: 1, name: 'CXO User' })
    expect(wrapper.vm.$.setupState.cxoUsers[0].option).toBe(true)
  })

  // ── requester type ─────────────────────────────────────────
  it('calls getSupportDataApi for requester type', async () => {
    mockGroupType.value = 'requester'
    mount('requester')
    await vi.waitFor(() => mockGetSupportDataApi.mock.calls.length > 0)
    expect(mockGetSupportDataApi).toHaveBeenCalledWith('requester')
  })

  it('does NOT call getUsersApi for requester type', () => {
    mockGroupType.value = 'requester'
    mount('requester')
    expect(mockGetUsersApi).not.toHaveBeenCalled()
  })

  it('populates qualificationOptions from getSupportDataApi response', async () => {
    mockGroupType.value = 'requester'
    const quals = [{ id: 'status', label: 'Status' }]
    mockGetSupportDataApi.mockResolvedValueOnce({ qualifications: quals })
    const wrapper = mount('requester')
    await vi.waitFor(() => wrapper.vm.$.setupState.qualificationOptions.length > 0)
    expect(wrapper.vm.$.setupState.qualificationOptions).toEqual(quals)
  })

  it('passes the user module so deleted requester fields resolve by name', async () => {
    mockGroupType.value = 'requester'
    mockGetSupportDataApi.mockResolvedValueOnce({ qualifications: [{ id: 'x', label: 'X' }] })
    const wrapper = mount('requester')
    await vi.waitFor(() => {
      expect(wrapper.findComponent({ name: 'QualificationList' }).exists()).toBe(true)
    })
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('moduleName')).toBe('user')
  })

  // ── preview drawer ─────────────────────────────────────────
  it('showDrawer starts as false', () => {
    const wrapper = mount('requester')
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('hideDrawer sets showDrawer to false', () => {
    const wrapper = mount('requester')
    wrapper.vm.$.setupState.showDrawer = true
    wrapper.vm.$.setupState.hideDrawer()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  // ── fetchPreviewResults ────────────────────────────────────
  it('fetchPreviewResults calls groupsPreviewApi with type, data, limit, offset', async () => {
    mockGroupType.value = 'requester'
    const wrapper = mount('requester', makeDefaultValue({ users: [1, 2] }))
    await wrapper.vm.$.setupState.fetchPreviewResults('requester', {}, 10, 0)
    expect(mockGroupsPreviewApi).toHaveBeenCalledWith(
      'requester',
      expect.objectContaining({ userIds: [1, 2] }),
      10,
      0
    )
  })

  // ── handleSubmit with qualifications ──────────────────────
  it('handleSubmit collects qualifications when qualificationList ref is set', async () => {
    mockGroupType.value = 'requester'
    mockGetSupportDataApi.mockResolvedValueOnce({ qualifications: [{ id: 'status' }] })
    const wrapper = mount('requester')
    await vi.waitFor(() => wrapper.vm.$.setupState.qualificationOptions.length > 0)
    // Manually attach a mock qualificationList ref
    const collectMock = vi.fn(() => ({ groups: [{ id: 1 }], operators: [] }))
    wrapper.vm.$.setupState.qualificationList = { collectQualifications: collectMock }
    wrapper.vm.$.setupState.handleSubmit()
    const emitted = wrapper.emitted('submit')
    expect(collectMock).toHaveBeenCalled()
    expect(emitted[0][0]).toHaveProperty('qualifications')
    expect(emitted[0][0].qualifications).toEqual({ groups: [{ id: 1 }], operators: [] })
  })

  // ── Access Scope field ────────────────────────────────────
  // The group hint sits behind an info icon beside the label, not as text under the picker.
  describe('access scope field', () => {
    const slotStub = (name) => ({ name, template: '<div><slot /></div>' })
    const mountWithField = (type = 'technician') =>
      shallowMount(UserGroupForm, {
        props: { defaultValue: makeDefaultValue(), type, processing: false },
        global: {
          stubs: {
            FlotoFixedView: slotStub('FlotoFixedView'),
            FlotoScrollView: slotStub('FlotoScrollView'),
            MRow: slotStub('MRow'),
            MCol: slotStub('MCol'),
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div class="stub-FlotoFormItem"><slot name="label" /><slot /></div>',
            },
            MTooltip: {
              name: 'MTooltip',
              template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
            },
          },
        },
      })
    const scopeField = (wrapper) => wrapper.find('#access-scope-picker')

    it('labels the field with an info icon whose tooltip carries the group hint', () => {
      const field = scopeField(mountWithField())
      const tooltip = field.find('.stub-MTooltip')

      expect(field.find('label').text()).toBe('access_scope')
      expect(tooltip.findComponent({ name: 'MIcon' }).attributes('name')).toBe('info-circle')
      expect(tooltip.text()).toContain('group_scope_hint')
    })

    it('no longer prints the hint as a line under the picker', () => {
      expect(scopeField(mountWithField()).find('small').exists()).toBe(false)
    })

    it('binds the picker to the group scopes', () => {
      const picker = scopeField(mountWithField()).findComponent({ name: 'AccessScopePicker' })

      expect(picker.exists()).toBe(true)
      expect(picker.attributes()).toHaveProperty('as-input')
    })

    it('shows no scope field for requester groups', () => {
      mockGroupType.value = 'requester'

      expect(scopeField(mountWithField('requester')).exists()).toBe(false)
    })
  })

  describe('full template', () => {
    const mockValidate = vi.fn()
    const mockSubmit = vi.fn()
    const FormStub = {
      name: 'FlotoForm',
      emits: ['submit'],
      setup(_, { expose }) {
        expose({ validate: (...a) => mockValidate(...a), submit: (...a) => mockSubmit(...a) })
      },
      template: '<form class="form"><slot /><slot name="submit" /></form>',
    }
    const stubs = {
      FlotoFixedView: { template: '<div><slot /></div>' },
      FlotoScrollView: { template: '<div><slot /></div>' },
      FlotoForm: FormStub,
      FlotoPageHeader: {
        name: 'FlotoPageHeader',
        props: ['title', 'backLink'],
        template: '<div class="hdr">{{ title }}<slot name="after-title" /></div>',
      },
      FlotoDrawer: {
        name: 'FlotoDrawer',
        props: ['open'],
        emits: ['hide'],
        template:
          '<div class="drawer"><slot name="title" /><slot name="trigger" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
      },
      FlotoFormItem: { name: 'FlotoFormItem', template: '<div class="item"><slot /></div>' },
      FlotoLink: { name: 'FlotoLink', template: '<a class="link"><slot /></a>' },
      FlotoBusinessHourPicker: { name: 'FlotoBusinessHourPicker', template: '<div />' },
      FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div />' },
      FlotoRequesterPicker: { name: 'FlotoRequesterPicker', template: '<div />' },
      MButton: {
        name: 'MButton',
        emits: ['click'],
        template: '<button @click="$emit(\'click\')"><slot /></button>',
      },
    }
    const mountFull = async (type, dv = makeDefaultValue()) => {
      mockGroupType.value = type
      const wrapper = fullMount(UserGroupForm, {
        props: { defaultValue: dv, type },
        global: { stubs },
      })
      await flushPromises()
      return wrapper
    }

    beforeEach(() => {
      mockValidate.mockResolvedValue(true)
      mockCollect.mockReturnValue({ groups: [], operators: [] })
    })

    it('technician form shows business hours and technician picker, with create title', async () => {
      const wrapper = await mountFull('technician')
      expect(wrapper.findComponent({ name: 'FlotoBusinessHourPicker' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoRequesterPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'QualificationList' }).exists()).toBe(false)
      expect(wrapper.find('.hdr').text()).toContain('create_value_group')
      expect(wrapper.find('#create-update-btn, button').text()).toBe('create')
    })

    it('uses edit wording when the group already has an id', async () => {
      const wrapper = await mountFull('technician', makeDefaultValue({ id: 5 }))
      expect(wrapper.find('.hdr').text()).toContain('edit_value_group')
      expect(wrapper.findAll('button').pop().text()).toBe('update')
    })

    it('requester form shows requester picker, qualifications and preview drawer', async () => {
      mockGetSupportDataApi.mockResolvedValueOnce({ qualifications: [{ id: 'status' }] })
      const wrapper = await mountFull('requester')
      expect(wrapper.findComponent({ name: 'FlotoRequesterPicker' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoBusinessHourPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'QualificationList' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'UserList' }).exists()).toBe(true)
    })

    it('the primary button submits the form through its ref', async () => {
      const wrapper = await mountFull('technician')
      await wrapper.find('button').trigger('click')
      expect(mockSubmit).toHaveBeenCalled()
    })

    it('form submit event emits the group data', async () => {
      const wrapper = await mountFull('technician', makeDefaultValue({ name: 'A' }))
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'A' })
    })

    const reqWithQual = async (dv) => {
      mockGetSupportDataApi.mockResolvedValueOnce({ qualifications: [{ id: 'status' }] })
      return mountFull('requester', dv)
    }
    const clickPreview = async (wrapper) => {
      await wrapper.find('#preview-btn, .drawer button').trigger('click')
      await flushPromises()
    }

    it('preview opens the drawer when users are selected', async () => {
      const wrapper = await reqWithQual(makeDefaultValue({ users: [1] }))
      await clickPreview(wrapper)
      expect(mockValidate).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    })

    it('preview opens the drawer when qualification groups exist', async () => {
      mockCollect.mockReturnValue({ groups: [{ id: 1 }], operators: [] })
      const wrapper = await reqWithQual(makeDefaultValue())
      await clickPreview(wrapper)
      expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
    })

    it('preview shows an error when there are neither users nor conditions', async () => {
      const wrapper = await reqWithQual(makeDefaultValue())
      await clickPreview(wrapper)
      expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
      expect(mockErrorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ duration: 5, message: expect.stringContaining('required') })
      )
    })

    it('preview does nothing when validation fails', async () => {
      mockValidate.mockRejectedValue(new Error('invalid'))
      const wrapper = await reqWithQual(makeDefaultValue({ users: [1] }))
      await clickPreview(wrapper)
      expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
      expect(mockErrorNotification).not.toHaveBeenCalled()
    })

    it('done button hides the drawer and the preview list fetches via the api', async () => {
      const wrapper = await reqWithQual(makeDefaultValue({ users: [1] }))
      await clickPreview(wrapper)
      const done = wrapper.findAll('button').find((b) => b.text() === 'done')
      await done.trigger('click')
      expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
      mockCollect.mockReturnValue({ groups: [{ id: 1 }], operators: [] })
      await wrapper.findComponent({ name: 'UserList' }).props('fetchFn')('requester', [], 10, 0)
      expect(mockGroupsPreviewApi).toHaveBeenCalledWith(
        'requester',
        { userIds: [1], qual: { groups: [{ id: 1 }], operators: [] } },
        10,
        0
      )
    })
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/user-groups/components/user-group-form.vue'),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})
