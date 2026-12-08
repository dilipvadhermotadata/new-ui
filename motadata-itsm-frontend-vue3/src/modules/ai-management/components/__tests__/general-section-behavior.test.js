import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  route: { params: {} },
  upload: vi.fn(),
  buildUrl: vi.fn((f) => `/secure/${f}`),
  random: vi.fn(),
  initUserGroups: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRoute: () => mocks.route }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/preference', () => ({ usePreferenceComputed: () => ({ maxAllowedFileSize: {} }) }))
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mocks.initUserGroups }),
}))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  uploadAvatarFileApi: mocks.upload,
  buildSecureImageUrl: mocks.buildUrl,
}))
vi.mock('@/modules/ai-management/utils', () => ({ getRandomRobotAvatar: mocks.random }))

import GeneralSection from '../general-section.vue'

const slotStub = { template: '<div><slot /></div>' }
const ItemStub = {
  name: 'FlotoFormItem',
  props: ['id', 'rules', 'modelValue', 'disabled', 'label'],
  template: '<div class="item"><slot /></div>',
  methods: { validate: vi.fn() },
}
const AttachmentStub = {
  name: 'FlotoAttachment',
  props: ['modelValue'],
  emits: ['update:modelValue', 'file-list-updated', 'upload-start', 'upload-done', 'upload-error'],
  template: '<div />',
}
const ModalStub = {
  name: 'AvatarSelectionModal',
  props: ['modelValue'],
  emits: ['select', 'update:modelValue'],
  template: '<div />',
}

let wrapper
const mountIt = async (model = {}, props = {}) => {
  const data = reactive(model)
  wrapper = shallowMount(GeneralSection, {
    props: {
      modelValue: data,
      'onUpdate:modelValue': (v) => wrapper.setProps({ modelValue: reactive(v) }),
      ...props,
    },
    global: {
      stubs: {
        MRow: slotStub,
        MCol: slotStub,
        FlotoFormItem: ItemStub,
        FlotoAttachment: AttachmentStub,
        AvatarSelectionModal: ModalStub,
        MButton: {
          name: 'MButton',
          template: '<button class="choose" @click="$emit(\'click\')"><slot /></button>',
          emits: ['click'],
        },
        MRadioGroup: { name: 'MRadioGroup', props: ['options', 'disabled'], template: '<div />' },
        MIcon: { name: 'MIcon', props: ['name'], template: '<i :class="name" />' },
        FlotoUserGroupPicker: {
          name: 'FlotoUserGroupPicker',
          props: ['modelValue', 'disabled'],
          template: '<div />',
        },
        FlotoRequesterPicker: {
          name: 'FlotoRequesterPicker',
          props: ['modelValue', 'disabled'],
          template: '<div />',
        },
      },
    },
  })
  await flushPromises()
  return data
}

describe('general-section behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.route.params = {}
    mocks.random.mockReturnValue(null)
    mocks.upload.mockResolvedValue({ refFileName: 'uploaded.png' })
    mocks.initUserGroups.mockResolvedValue()
  })
  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
  })

  it.each([
    [
      'agent',
      'basic_information_subtitle',
      'agent-name-input',
      'agent_avatar',
      'configuration_and_access',
    ],
    ['team', 'basic_information_subtitle_team', 'team-name-input', 'team_avatar', 'access'],
  ])(
    'renders %s labels and name field',
    async (type, subtitle, nameId, avatarLabel, accessTitle) => {
      await mountIt({}, { componentProps: type })
      const text = wrapper.text()
      expect(text).toContain(subtitle)
      expect(text).toContain(avatarLabel)
      expect(wrapper.findAll('h6').map((h) => h.text())).toContain(accessTitle)
      const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((c) => c.props('id'))
      expect(ids).toContain(nameId)
      expect(ids).not.toContain(type === 'team' ? 'agent-name-input' : 'team-name-input')
    }
  )

  it('loads user groups, then fills defaults for a new record', async () => {
    const data = await mountIt({})
    expect(mocks.initUserGroups).toHaveBeenCalled()
    expect(data).toMatchObject({
      tags: [],
      accessLevel: 'public',
      groupIds: [],
      userIds: [],
      iconAttachment: null,
    })
  })

  it('does not default accessLevel in edit mode, and keeps existing values', async () => {
    mocks.route.params = { id: '5' }
    const data = await mountIt({
      tags: ['x'],
      groupIds: [1],
      userIds: [2],
      iconAttachment: { a: 1 },
    })
    expect(data.accessLevel).toBeUndefined()
    expect(data).toMatchObject({
      tags: ['x'],
      groupIds: [1],
      userIds: [2],
      iconAttachment: { a: 1 },
    })
  })

  it.each([[0], ['private']])('keeps an explicit accessLevel %s on create', async (lvl) => {
    const data = await mountIt({ accessLevel: lvl })
    expect(data.accessLevel).toBe(lvl)
  })

  it('assigns a random uploaded avatar on create when none exists', async () => {
    mocks.random.mockReturnValue({ file: new File(['x'], 'r.svg') })
    await mountIt({})
    expect(mocks.upload).toHaveBeenCalledTimes(1)
    const emitted = wrapper.emitted('update:modelValue').at(-1)[0]
    expect(emitted.iconAttachment).toEqual({ refFileName: 'uploaded.png' })
  })

  it.each([
    ['edit mode', { id: '1' }, {}],
    ['existing avatar', {}, { avatar: 'icon:x' }],
    ['existing attachment', {}, { iconAttachment: { refFileName: 'a.png' } }],
  ])('does not assign a random avatar for %s', async (_l, params, model) => {
    mocks.route.params = params
    mocks.random.mockReturnValue({ file: new File(['x'], 'r.svg') })
    await mountIt(model)
    expect(mocks.random).not.toHaveBeenCalled()
  })

  it('survives a random-avatar failure', async () => {
    mocks.random.mockImplementation(() => {
      throw new Error('bad')
    })
    await mountIt({})
    expect(console.error).toHaveBeenCalled()
    expect(mocks.upload).not.toHaveBeenCalled()
  })

  describe('avatar preview', () => {
    const img = () => wrapper.find('img')

    it('shows no image and no spinner when there is no avatar', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({})
      expect(img().exists()).toBe(false)
      expect(wrapper.find('i.spinner-third').exists()).toBe(false)
    })

    it('uses the saved attachment refFileName via the secure url', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ iconAttachment: { refFileName: 'saved.png' } })
      expect(img().attributes('src')).toBe('/secure/saved.png')
    })

    it.each([
      ['response.previewUrl', { response: { previewUrl: '/p.png' } }, '/p.png'],
      ['response.refFileName', { response: { refFileName: 'r.png' } }, '/secure/r.png'],
    ])('uses attachment %s', async (_l, att, src) => {
      mocks.route.params = { id: '1' }
      await mountIt({ iconAttachment: att })
      expect(img().attributes('src')).toBe(src)
    })

    it('falls back to an object avatar', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ avatar: { refFileName: 'obj.png' } })
      expect(img().attributes('src')).toBe('/secure/obj.png')
    })

    it('ignores string avatars (icon: refs) for the preview', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ avatar: 'icon:robot' })
      expect(img().exists()).toBe(false)
    })

    it.each([
      ['preview', { preview: '/a' }, '/a'],
      ['thumbUrl', { thumbUrl: '/b' }, '/b'],
      ['url', { url: '/c' }, '/c'],
      ['response.previewUrl', { response: { previewUrl: '/d' } }, '/d'],
      ['response.refFileName', { response: { refFileName: 'e.png' } }, '/secure/e.png'],
    ])('prefers the freshly uploaded file list (%s)', async (_l, file, src) => {
      mocks.route.params = { id: '1' }
      await mountIt({ iconAttachment: { refFileName: 'old.png' } })
      wrapper
        .findComponent({ name: 'FlotoAttachment' })
        .vm.$emit('file-list-updated', [{ x: 1 }, file])
      await flushPromises()
      expect(img().attributes('src')).toBe(src)
    })

    it('falls back to the saved attachment when the upload file has no preview', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ iconAttachment: { refFileName: 'old.png' } })
      wrapper.findComponent({ name: 'FlotoAttachment' }).vm.$emit('file-list-updated', [{}])
      await flushPromises()
      expect(img().attributes('src')).toBe('/secure/old.png')
    })

    it('clears the upload preview when the file list is emptied or invalid', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ iconAttachment: { refFileName: 'old.png' } })
      const att = wrapper.findComponent({ name: 'FlotoAttachment' })
      att.vm.$emit('file-list-updated', [{ preview: '/new' }])
      await flushPromises()
      expect(img().attributes('src')).toBe('/new')
      att.vm.$emit('file-list-updated', null)
      await flushPromises()
      expect(img().attributes('src')).toBe('/secure/old.png')
    })

    it('shows a spinner instead of the image while uploading, then recovers', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ iconAttachment: { refFileName: 'old.png' } })
      const att = wrapper.findComponent({ name: 'FlotoAttachment' })
      att.vm.$emit('upload-start')
      await flushPromises()
      expect(img().exists()).toBe(false)
      expect(wrapper.find('i.spinner-third').exists()).toBe(true)
      att.vm.$emit('upload-error')
      await flushPromises()
      expect(img().exists()).toBe(true)
      att.vm.$emit('upload-start')
      att.vm.$emit('upload-done')
      await flushPromises()
      expect(wrapper.find('i.spinner-third').exists()).toBe(false)
    })
  })

  it('handleAvatarChange stores the first attachment and normalizes non-arrays', async () => {
    mocks.route.params = { id: '1' }
    await mountIt({ name: 'n' })
    const att = wrapper.findComponent({ name: 'FlotoAttachment' })
    att.vm.$emit('update:modelValue', [{ uid: 1 }, { uid: 2 }])
    expect(wrapper.emitted('update:modelValue').at(-1)[0]).toMatchObject({
      name: 'n',
      iconAttachment: { uid: 1 },
    })
    await flushPromises()
    wrapper.findComponent({ name: 'FlotoAttachment' }).vm.$emit('update:modelValue', 'junk')
    expect(wrapper.emitted('update:modelValue').at(-1)[0].iconAttachment).toBeNull()
  })

  it('feeds the stored attachment to the uploader', async () => {
    mocks.route.params = { id: '1' }
    await mountIt({ iconAttachment: { uid: 9 } })
    expect(wrapper.findComponent({ name: 'FlotoAttachment' }).props('modelValue')).toEqual([
      { uid: 9 },
    ])
  })

  it('opens the avatar modal from Choose', async () => {
    mocks.route.params = { id: '1' }
    await mountIt({})
    expect(wrapper.findComponent({ name: 'AvatarSelectionModal' }).props('modelValue')).toBe(false)
    await wrapper.find('.choose').trigger('click')
    expect(wrapper.findComponent({ name: 'AvatarSelectionModal' }).props('modelValue')).toBe(true)
  })

  describe('avatar modal selection', () => {
    const select = (a) =>
      wrapper.findComponent({ name: 'AvatarSelectionModal' }).vm.$emit('select', a)

    it('uploads a file avatar and stores the returned attachment', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ name: 'n' })
      const file = new File(['x'], 'a.png')
      select({ file, icon: 'robot' })
      await flushPromises()
      expect(mocks.upload).toHaveBeenCalledWith(file)
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toMatchObject({
        iconAttachment: { refFileName: 'uploaded.png' },
      })
    })

    it('falls back to the icon when the upload fails', async () => {
      mocks.route.params = { id: '1' }
      mocks.upload.mockRejectedValue(new Error('x'))
      await mountIt({ iconAttachment: { a: 1 } })
      select({ file: new File(['x'], 'a.png'), icon: 'robot' })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toMatchObject({
        avatar: 'icon:robot',
        iconAttachment: null,
      })
      expect(wrapper.find('i.spinner-third').exists()).toBe(false)
    })

    it('leaves the model untouched when the upload fails and there is no icon', async () => {
      mocks.route.params = { id: '1' }
      mocks.upload.mockRejectedValue(new Error('x'))
      await mountIt({})
      select({ file: new File(['x'], 'a.png') })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })
  })

  describe('access level', () => {
    it('shows user/group pickers only for restricted access', async () => {
      mocks.route.params = { id: '1' }
      await mountIt({ accessLevel: 'private' })
      expect(wrapper.findComponent({ name: 'FlotoUserGroupPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoRequesterPicker' }).exists()).toBe(false)
      wrapper.unmount()
      await mountIt({ accessLevel: 'restricted', groupIds: [1], userIds: [] })
      expect(wrapper.findComponent({ name: 'FlotoUserGroupPicker' }).props('modelValue')).toEqual([
        1,
      ])
      expect(wrapper.findComponent({ name: 'FlotoRequesterPicker' }).exists()).toBe(true)
    })

    it('offers public, private and restricted options', async () => {
      await mountIt({})
      expect(
        wrapper
          .findComponent({ name: 'MRadioGroup' })
          .props('options')
          .map((o) => o.value)
      ).toEqual(['public', 'private', 'restricted'])
    })

    it('disabled mode hides the upload controls and disables inputs', async () => {
      await mountIt({ accessLevel: 'restricted' }, { disabled: true })
      expect(wrapper.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(false)
      expect(wrapper.find('.choose').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MRadioGroup' }).props('disabled')).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoUserGroupPicker' }).props('disabled')).toBe(true)
    })

    const ruleFor = () =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('id') === 'user-access-level')
        .props('rules')

    it('restricted rule: passes for non-restricted, and for any selected group/user', async () => {
      await mountIt({ accessLevel: 'private' })
      const s = wrapper.vm.$.setupState
      expect(s.restrictedAccessRule([])).toBe(true)
      wrapper.unmount()
      const data = await mountIt({ accessLevel: 'restricted', groupIds: [1] })
      expect(ruleFor()([])).toBe(true)
      data.groupIds = []
      data.userIds = [4]
      expect(ruleFor()([])).toBe(true)
    })

    it('restricted rule: accepts the passed value, otherwise returns the required message', async () => {
      const data = await mountIt({ accessLevel: 'restricted' })
      data.groupIds = []
      data.userIds = []
      const rule = ruleFor()
      expect(rule([7])).toBe(true)
      expect(rule([])).toBe('user_group_access_level / user_access_level required')
      expect(rule(undefined)).toContain('required')
    })

    it('revalidates the restricted fields when access level or selections change', async () => {
      const data = await mountIt({ accessLevel: 'restricted', groupIds: [], userIds: [] })
      const spy = vi.spyOn(wrapper.vm.$.setupState.userGroupFieldRef, 'validate')
      data.groupIds.push(3)
      await flushPromises()
      expect(spy).toHaveBeenCalled()
      spy.mockClear()
      data.accessLevel = 'private'
      await flushPromises()
      expect(spy).toHaveBeenCalled()
    })
  })
})
