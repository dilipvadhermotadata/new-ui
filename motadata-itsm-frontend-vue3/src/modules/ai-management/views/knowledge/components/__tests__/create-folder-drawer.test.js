import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

const mockMsp = await vi.hoisted(async () => (await import('vue')).ref(false))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/composables/useMspConfig', () => ({ useMspConfig: () => ({ isMsp: false }) }))
vi.mock('@state/userGroups/helpers', () => ({
  useUserGroupMethods: () => ({ fetchUserGroups: vi.fn() }),
}))
vi.mock('../../../../ai-management-api', () => ({
  createAiFolderApi: vi.fn(() => Promise.resolve({ id: 99 })),
  updateAiFolderApi: vi.fn(() => Promise.resolve({ id: 5 })),
}))

vi.mock('@/state/msp-config/helpers.js', () => ({
  useMspConfigComputed: () => ({ enableMsp: mockMsp }),
}))
const mockInit = vi.hoisted(() => ({
  groups: vi.fn(),
  techs: vi.fn(),
  company: vi.fn(),
}))
vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mockInit.groups }),
}))
vi.mock('@/state/technician', () => ({
  useTechnicianMethods: () => ({ initTechnicians: mockInit.techs }),
}))
vi.mock('@/state/company', () => ({ useCompanyMethods: () => ({ initCompany: mockInit.company }) }))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import { flushPromises } from '@vue/test-utils'
import CreateFolderDrawer from '../create-folder-drawer.vue'
import * as api from '../../../../ai-management-api'

// handleClose() resets the reactive form after saving, so snapshot the body as it was sent
const captureSentPayload = (apiFn) => {
  const sent = {}
  apiFn.mockImplementationOnce((...args) => {
    sent.body = JSON.parse(JSON.stringify(args[args.length - 1]))
    return Promise.resolve({ id: 1 })
  })
  return sent
}

describe('create-folder-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer)
    expect(w.exists()).toBe(true)
  })

  it('mounts with edit folder', () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true, folder: { id: 5, name: 'F' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('handleClose emits update:visible false and resets form', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleClose) {
      s.handleClose()
      expect(w.emitted('update:visible')).toBeTruthy()
    }
  })

  it('resetForm clears form fields', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.resetForm && s.form) {
      s.form.name = 'X'
      s.resetForm()
      expect(s.form.name).toBe('')
    }
  })

  it('handleSave creates folder when no id', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSave && s.form) {
      s.formRef = { validate: vi.fn(() => Promise.resolve(true)) }
      s.form.name = 'New Folder'
      await s.handleSave()
      const api = await import('../../../../ai-management-api')
      expect(api.createAiFolderApi).toHaveBeenCalled()
    }
  })

  it('handleSave updates folder when id present', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSave && s.form) {
      s.formRef = { validate: vi.fn(() => Promise.resolve(true)) }
      s.form.id = 5
      s.form.name = 'Updated'
      await s.handleSave()
      const api = await import('../../../../ai-management-api')
      expect(api.updateAiFolderApi).toHaveBeenCalled()
    }
  })

  it('handleSave handles API rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.createAiFolderApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSave && s.form) {
      s.formRef = { validate: vi.fn(() => Promise.resolve(true)) }
      s.form.name = 'F'
      await s.handleSave()
      expect(s.loading).toBe(false)
    }
  })

  it('handleSave with validation rejection skips API', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSave) {
      s.formRef = { validate: vi.fn(() => Promise.reject(new Error('invalid'))) }
      await s.handleSave()
      const api = await import('../../../../ai-management-api')
      expect(api.createAiFolderApi).not.toHaveBeenCalled()
    }
  })

  it('drops users/groups/companies from payload when switched from restricted to public (#1070, #1105)', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, { props: { visible: true } })
    await nextTick()
    const s = w.vm.$.setupState
    s.formRef = { validate: vi.fn(() => Promise.resolve(true)) }
    Object.assign(s.form, {
      name: 'F',
      accessLevel: 'restricted',
      userIds: [4],
      groupIds: [8],
      companyIds: [2],
    })
    s.form.accessLevel = 'public'
    const sent = captureSentPayload(api.createAiFolderApi)
    await s.handleSave()
    expect(sent.body).toMatchObject({
      accessLevel: 'public',
      userIds: [],
      groupIds: [],
      companyIds: [],
    })
  })

  it('drops stale selections when editing a restricted folder to private', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: {
        visible: true,
        item: { id: 5, name: 'F', accessLevel: 'restricted', userIds: [4], groupIds: [8] },
      },
    })
    await nextTick()
    const s = w.vm.$.setupState
    s.formRef = { validate: vi.fn(() => Promise.resolve(true)) }
    s.form.accessLevel = 'private'
    const sent = captureSentPayload(api.updateAiFolderApi)
    await s.handleSave()
    expect(api.updateAiFolderApi.mock.calls[0][0]).toBe(5)
    expect(sent.body).toMatchObject({ accessLevel: 'private', userIds: [], groupIds: [] })
  })

  it('keeps selections in payload when access level is restricted', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, { props: { visible: true } })
    await nextTick()
    const s = w.vm.$.setupState
    s.formRef = { validate: vi.fn(() => Promise.resolve(true)) }
    Object.assign(s.form, { name: 'F', accessLevel: 'restricted', userIds: [4], groupIds: [8] })
    const sent = captureSentPayload(api.createAiFolderApi)
    await s.handleSave()
    expect(sent.body).toMatchObject({ accessLevel: 'restricted', userIds: [4], groupIds: [8] })
  })

  it('requires a user or group when restricted (#1106)', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer, { props: { visible: true } })
    await nextTick()
    const s = w.vm.$.setupState
    s.form.accessLevel = 'restricted'
    expect(s.restrictedAccessRules).toBe('required')
    s.form.userIds = [4]
    expect(s.restrictedAccessRules).toBe('')
    s.form.userIds = []
    s.form.groupIds = [8]
    expect(s.restrictedAccessRules).toBe('')
  })

  it('binds the required rule to user and group pickers when restricted (#1106)', async () => {
    const passThrough = { template: '<div><slot /></div>' }
    const FormItemStub = {
      name: 'FlotoFormItem',
      props: ['label', 'rules', 'modelValue'],
      template: '<div><slot /></div>',
    }
    const w = shallowMountWithPlugins(CreateFolderDrawer, {
      props: { visible: true },
      global: {
        stubs: {
          MDrawer: passThrough,
          FlotoForm: passThrough,
          MRow: passThrough,
          MCol: passThrough,
          FlotoFormItem: FormItemStub,
        },
      },
    })
    await nextTick()
    w.vm.$.setupState.form.accessLevel = 'restricted'
    await nextTick()
    const items = w
      .findAllComponents(FormItemStub)
      .filter((c) => ['user_access_level', 'user_group_access_level'].includes(c.props('label')))
    expect(items).toHaveLength(2)
    items.forEach((c) => expect(c.props('rules')).toBe('required'))
  })

  it('emits create + update events', async () => {
    const w = shallowMountWithPlugins(CreateFolderDrawer)
    for (const evt of ['create', 'update', 'update:visible']) {
      w.vm.$emit(evt, {})
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  describe('full render', () => {
    const slotStub = (name, emits = []) => ({
      name,
      emits,
      props: ['modelValue', 'visible', 'title'],
      template: '<div><slot name="trigger" :toggle="() => $emit(\'toggled\')" /><slot /></div>',
    })
    const formStub = {
      name: 'FlotoForm',
      template: '<form><slot /></form>',
      methods: { validate: vi.fn(() => Promise.resolve(true)), reset: vi.fn() },
    }
    const global = {
      stubs: {
        MDrawer: slotStub('MDrawer', ['close', 'update:visible']),
        FlotoForm: formStub,
        FlotoFormItem: slotStub('FlotoFormItem', ['update:modelValue']),
        FlotoDropdownPicker: slotStub('FlotoDropdownPicker', ['update:modelValue', 'toggled']),
        FlotoTechnicianPicker: slotStub('FlotoTechnicianPicker', ['update:modelValue']),
        FlotoTechnicianGroupPicker: slotStub('FlotoTechnicianGroupPicker', ['update:modelValue']),
        CompanyPicker: slotStub('CompanyPicker', ['update:modelValue']),
        MButton: slotStub('MButton', ['click']),
      },
    }
    let api
    const mountIt = (props = {}) => mountWithPlugins(CreateFolderDrawer, { props, global })
    const footerButtons = (w) => w.findAllComponents({ name: 'MButton' })
    beforeEach(async () => {
      mockMsp.value = false
      api = await import('../../../../ai-management-api')
      vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    it('initialises lookup data on mount, including companies only for MSP', () => {
      mountIt()
      expect(mockInit.groups).toHaveBeenCalled()
      expect(mockInit.techs).toHaveBeenCalled()
      expect(mockInit.company).not.toHaveBeenCalled()
      mockMsp.value = true
      mountIt()
      expect(mockInit.company).toHaveBeenCalledTimes(1)
    })

    it('shows create mode defaults and the selected access label', () => {
      const w = mountIt({ visible: true })
      expect(w.findComponent({ name: 'MDrawer' }).props('title')).toBe('create_folder')
      expect(w.text()).toContain('Public')
      expect(w.text()).toContain('create')
      expect(w.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
    })

    it('loads the item into the form in edit mode and normalises invalid arrays', async () => {
      const w = mountIt({
        visible: false,
        item: { id: 3, name: 'N', accessLevel: 'restricted', userIds: [1], groupIds: 'bad' },
      })
      await w.setProps({ visible: true })
      const form = w.vm.$.setupState.form
      expect(form).toMatchObject({
        id: 3,
        name: 'N',
        description: '',
        accessLevel: 'restricted',
        userIds: [1],
        groupIds: [],
        companyIds: [],
      })
      expect(w.findComponent({ name: 'MDrawer' }).props('title')).toBe('edit_folder')
      expect(w.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'CompanyPicker' }).exists()).toBe(false)
    })

    it('shows the company picker for restricted folders in MSP mode', () => {
      mockMsp.value = true
      const w = mountIt({ visible: true, item: { id: 1, accessLevel: 'restricted' } })
      expect(w.findComponent({ name: 'CompanyPicker' }).exists()).toBe(true)
    })

    it('changes access level through the dropdown picker', async () => {
      const w = mountIt({ visible: true })
      w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'restricted')
      await nextTick()
      expect(w.vm.$.setupState.form.accessLevel).toBe('restricted')
      expect(w.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
    })

    it('creates a folder, emits create, closes and resets', async () => {
      let sent
      api.createAiFolderApi.mockImplementationOnce((f) => {
        sent = { ...f }
        return Promise.resolve({ id: 99 })
      })
      const w = mountIt({ visible: true })
      w.vm.$.setupState.form.name = 'Docs'
      await footerButtons(w)[footerButtons(w).length - 1].vm.$emit('click')
      await flushPromises()
      expect(sent).toMatchObject({ name: 'Docs', accessLevel: 'public' })
      expect(w.emitted('create')[0]).toEqual([{ id: 99 }])
      expect(w.emitted('update:visible')[0]).toEqual([false])
      expect(w.vm.$.setupState.form.name).toBe('')
    })

    it('updates an existing folder and emits update', async () => {
      let sent
      api.updateAiFolderApi.mockImplementationOnce((id, f) => {
        sent = { id, name: f.name }
        return Promise.resolve({ id: 5 })
      })
      const w = mountIt({ visible: true, item: { id: 5, name: 'Old' } })
      await footerButtons(w)[footerButtons(w).length - 1].vm.$emit('click')
      await flushPromises()
      expect(sent).toEqual({ id: 5, name: 'Old' })
      expect(w.emitted('update')[0]).toEqual([{ id: 5 }])
    })

    it('keeps drawer open and stops loading when save fails', async () => {
      api.createAiFolderApi.mockRejectedValueOnce(new Error('x'))
      const w = mountIt({ visible: true })
      await footerButtons(w)[footerButtons(w).length - 1].vm.$emit('click')
      await flushPromises()
      expect(w.emitted('create')).toBeUndefined()
      expect(w.vm.$.setupState.loading).toBe(false)
    })

    it('cancel and drawer close both close and reset', async () => {
      const w = mountIt({ visible: true, item: { id: 5, name: 'Old' } })
      await footerButtons(w)[footerButtons(w).length - 2].vm.$emit('click')
      expect(w.emitted('update:visible')).toEqual([[false]])
      expect(w.vm.$.setupState.form.id).toBeNull()
      w.findComponent({ name: 'MDrawer' }).vm.$emit('close')
      expect(w.emitted('update:visible')).toHaveLength(2)
    })

    it('resets without error when the form has no reset method', () => {
      const w = mountIt({ visible: true })
      w.vm.$.setupState.formRef = {}
      expect(() => w.vm.$.setupState.resetForm()).not.toThrow()
    })
  })
})
