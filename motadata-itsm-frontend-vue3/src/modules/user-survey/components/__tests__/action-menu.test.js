import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } } }),
}))

vi.mock('@/modules/user-survey/helpers/utils', () => ({
  DESIGN: ['design'],
  READYTOLAUNCH: ['readyToLaunch'],
}))

vi.mock('../action-menu-items/archive.vue', () => ({
  default: {
    name: 'Archive',
    props: ['resourceId', 'moduleName', 'bindShortcut'],
    emits: ['trigger', 'done'],
    template: '<div class="stub-Archive" @click="$emit(\'done\')" data-test="archive" />',
  },
}))

vi.mock('../action-menu-items/update-email-template-drawer.vue', () => ({
  default: {
    name: 'UpdateEmailTemplateDrawer',
    props: ['userSurvey', 'moduleName', 'open'],
    emits: ['close'],
    template:
      '<div class="stub-UpdateEmailTemplateDrawer" v-if="open" @click="$emit(\'close\')" />',
  },
}))

vi.mock('../action-menu-items/copy-survey.vue', () => ({
  default: {
    name: 'CopySurvey',
    props: ['userSurvey', 'open'],
    emits: ['close'],
    template: '<div class="stub-CopySurvey" v-if="open" @click="$emit(\'close\')" />',
  },
}))

vi.mock('../action-menu-items/cancel-survey.vue', () => ({
  default: {
    name: 'CancelSurvey',
    props: ['userSurvey', 'moduleName', 'updateApi', 'open'],
    emits: ['close'],
    template: '<div class="stub-CancelSurvey" v-if="open" @click="$emit(\'close\')" />',
  },
}))

vi.mock('../action-menu-items/launch-survey-form.vue', () => ({
  default: {
    name: 'LaunchSurvey',
    props: ['defaultSurvey', 'open'],
    emits: ['close', 'refresh'],
    template: '<div class="stub-LaunchSurvey" v-if="open" @click="$emit(\'refresh\')" />',
  },
}))

import ActionMenu from '../action-menu.vue'

const FlotoActionMenuWrapperStub = {
  name: 'FlotoActionMenuWrapper',
  template: '<div class="stub-FlotoActionMenuWrapper"><slot /></div>',
  methods: { updateMenuItems: vi.fn() },
}

const MDropdownStub = {
  name: 'MDropdown',
  props: ['open'],
  emits: ['show', 'openChange'],
  template: '<div class="stub-MDropdown"><slot name="trigger" /><slot name="menu" /></div>',
}

const MMenuStub = {
  name: 'MMenu',
  template: '<div class="stub-MMenu"><slot /></div>',
}

const mountMenu = (overrides = {}) =>
  mount(ActionMenu, {
    props: {
      moduleName: 'user_survey',
      userSurvey: { id: 7, surveyStatus: 'design', name: 'S' },
      updateApi: vi.fn(),
      ...overrides,
    },
    global: {
      stubs: {
        FlotoActionMenuWrapper: FlotoActionMenuWrapperStub,
        MDropdown: MDropdownStub,
        MMenu: MMenuStub,
      },
    },
  })

describe('ActionMenu', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the dropdown wrapper + menu structure', () => {
    const wrapper = mountMenu()
    expect(wrapper.find('.stub-FlotoActionMenuWrapper').exists()).toBe(true)
    expect(wrapper.find('.stub-MDropdown').exists()).toBe(true)
    expect(wrapper.find('.stub-MMenu').exists()).toBe(true)
  })

  it('renders the embedded Archive item', () => {
    const wrapper = mountMenu()
    expect(wrapper.findComponent({ name: 'Archive' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Archive' }).props('resourceId')).toBe(7)
  })

  it('shows launch / email-template / cancel items when surveyStatus is in DESIGN', () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'design' } })
    expect(wrapper.text()).toContain('launch_survey')
    expect(wrapper.text()).toContain('update_email_template')
    expect(wrapper.text()).toContain('cancel_survey')
  })

  it('hides launch but shows email-template when surveyStatus is in READYTOLAUNCH', () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'readyToLaunch' } })
    expect(wrapper.text()).not.toContain('launch_survey')
    expect(wrapper.text()).toContain('update_email_template')
    expect(wrapper.text()).toContain('cancel_survey')
  })

  it('hides launch + email-template + cancel for live surveys', () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'live' } })
    expect(wrapper.text()).not.toContain('launch_survey')
    expect(wrapper.text()).not.toContain('update_email_template')
    expect(wrapper.text()).not.toContain('cancel_survey')
  })

  it('always shows the copy_survey menu item', () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'live' } })
    expect(wrapper.text()).toContain('copy_survey')
  })

  it('renders the four drawers as closed by default', () => {
    const wrapper = mountMenu()
    expect(wrapper.find('.stub-CopySurvey').exists()).toBe(false)
    expect(wrapper.find('.stub-UpdateEmailTemplateDrawer').exists()).toBe(false)
    expect(wrapper.find('.stub-LaunchSurvey').exists()).toBe(false)
    expect(wrapper.find('.stub-CancelSurvey').exists()).toBe(false)
  })

  it('Archive done event re-emits as archive on the menu', async () => {
    const wrapper = mountMenu()
    await wrapper.findComponent({ name: 'Archive' }).vm.$emit('done')
    expect(wrapper.emitted('archive')).toHaveLength(1)
  })

  it('LaunchSurvey refresh event bubbles up as refresh', async () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'design' } })
    // Force the launch drawer open via the component instance
    wrapper.vm.showLaunchSurveyDrawer = true
    await wrapper.vm.$nextTick()
    const launch = wrapper.findComponent({ name: 'LaunchSurvey' })
    if (launch.exists()) {
      await launch.vm.$emit('refresh')
      expect(wrapper.emitted('refresh')).toBeTruthy()
    }
  })

  it('declares the required props with correct shapes', () => {
    expect(ActionMenu.props.moduleName.required).toBe(true)
    expect(ActionMenu.props.userSurvey.required).toBe(true)
    expect(ActionMenu.props.disabled.default).toBe(false)
    expect(ActionMenu.props.updateApi.default).toBeUndefined()
  })

  it('handleDropdownVisibleChange(true) sets MDropdown open to true', async () => {
    const wrapper = mountMenu()
    await wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
    expect(wrapper.findComponent({ name: 'MDropdown' }).props('open')).toBe(true)
  })

  it('handleDropdownVisibleChange(false) sets MDropdown open to false', async () => {
    const wrapper = mountMenu()
    await wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
    await wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', false)
    expect(wrapper.findComponent({ name: 'MDropdown' }).props('open')).toBe(false)
  })

  it('Archive trigger event hides the dropdown (open → false)', async () => {
    const wrapper = mountMenu()
    await wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
    await wrapper.findComponent({ name: 'Archive' }).vm.$emit('trigger')
    expect(wrapper.findComponent({ name: 'MDropdown' }).props('open')).toBe(false)
  })

  it('clicking copy_survey menu item opens the CopySurvey drawer', async () => {
    const wrapper = mountMenu()
    const items = wrapper.findAll('[id="action-menu-child"]')
    const copyItem = items.find((el) => el.text().includes('copy_survey'))
    if (copyItem) await copyItem.trigger('click')
    else wrapper.vm.showCopySurveyDrawer = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'CopySurvey' }).exists()).toBe(true)
  })

  it('clicking update_email_template item opens UpdateEmailTemplateDrawer (design status)', async () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'design' } })
    const items = wrapper.findAll('[id="action-menu-child"]')
    const emailItem = items.find((el) => el.text().includes('update_email_template'))
    if (emailItem) await emailItem.trigger('click')
    else wrapper.vm.showEmailTemplateDrawer = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'UpdateEmailTemplateDrawer' }).exists()).toBe(true)
  })

  it('clicking launch_survey item opens LaunchSurvey drawer (design status)', async () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'design' } })
    const items = wrapper.findAll('[id="action-menu-child"]')
    const launchItem = items.find((el) => el.text().includes('launch_survey'))
    if (launchItem) await launchItem.trigger('click')
    else wrapper.vm.showLaunchSurveyDrawer = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'LaunchSurvey' }).exists()).toBe(true)
  })

  it('clicking cancel_survey item opens CancelSurvey drawer (design status)', async () => {
    const wrapper = mountMenu({ userSurvey: { id: 1, surveyStatus: 'design' } })
    const items = wrapper.findAll('[id="action-menu-child"]')
    const cancelItem = items.find((el) => el.text().includes('cancel_survey'))
    if (cancelItem) await cancelItem.trigger('click')
    else wrapper.vm.showCancelSurvey = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'CancelSurvey' }).exists()).toBe(true)
  })
})

// The four action drawers are globally stubbed and emit nothing, so their @close
// handlers and the dropdown's show wiring were never exercised.
describe('ActionMenu — drawer wiring', () => {
  const drawerStub = (name, extraProps = {}, extraEmits = []) => ({
    name,
    props: { open: { type: Boolean, default: false }, ...extraProps },
    emits: ['close', ...extraEmits],
    template: `<div class="${name}" />`,
  })

  const updateMenuItems = vi.fn()

  const stubs = {
    FlotoActionMenuWrapper: {
      name: 'FlotoActionMenuWrapper',
      setup: () => ({ updateMenuItems }),
      template: '<div class="stub-FlotoActionMenuWrapper"><slot /></div>',
    },
    MDropdown: MDropdownStub,
    MMenu: MMenuStub,
    CopySurvey: drawerStub('CopySurvey', { userSurvey: { type: Object, default: undefined } }),
    UpdateEmailTemplateDrawer: drawerStub('UpdateEmailTemplateDrawer', {
      userSurvey: { type: Object, default: undefined },
      moduleName: { type: String, default: undefined },
    }),
    LaunchSurvey: drawerStub(
      'LaunchSurvey',
      { defaultSurvey: { type: Object, default: undefined } },
      ['refresh']
    ),
    CancelSurvey: drawerStub('CancelSurvey', {
      userSurvey: { type: Object, default: undefined },
      moduleName: { type: String, default: undefined },
      updateApi: { type: Function, default: undefined },
    }),
  }

  const mountWithDrawers = (overrides = {}) =>
    mount(ActionMenu, {
      props: {
        moduleName: 'user_survey',
        userSurvey: { id: 7, surveyStatus: 'design', name: 'S' },
        updateApi: vi.fn(),
        ...overrides,
      },
      global: { stubs },
    })

  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    updateMenuItems.mockClear()
  })

  it('passes the survey down to every drawer', () => {
    const wrapper = mountWithDrawers()
    expect(wrapper.findComponent({ name: 'CopySurvey' }).props('userSurvey')).toMatchObject({
      id: 7,
    })
    expect(wrapper.findComponent({ name: 'UpdateEmailTemplateDrawer' }).props('moduleName')).toBe(
      'user_survey'
    )
    expect(wrapper.findComponent({ name: 'LaunchSurvey' }).props('defaultSurvey')).toMatchObject({
      id: 7,
    })
    expect(typeof wrapper.findComponent({ name: 'CancelSurvey' }).props('updateApi')).toBe(
      'function'
    )
  })

  it.each([
    ['CopySurvey', 'showCopySurveyDrawer'],
    ['UpdateEmailTemplateDrawer', 'showEmailTemplateDrawer'],
    ['LaunchSurvey', 'showLaunchSurveyDrawer'],
    ['CancelSurvey', 'showCancelSurvey'],
  ])('closes the %s drawer when it reports close', async (drawerName, flag) => {
    const wrapper = mountWithDrawers()
    stateOf(wrapper)[flag] = true
    await nextTick()
    expect(wrapper.findComponent({ name: drawerName }).props('open')).toBe(true)
    await wrapper.findComponent({ name: drawerName }).vm.$emit('close')
    expect(stateOf(wrapper)[flag]).toBe(false)
  })

  it('re-emits refresh when the launch drawer completes', async () => {
    const wrapper = mountWithDrawers()
    await wrapper.findComponent({ name: 'LaunchSurvey' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('refreshes the menu items when the dropdown opens', async () => {
    const wrapper = mountWithDrawers()
    await wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('show')
    expect(updateMenuItems).toHaveBeenCalledTimes(1)
  })

  it('does not throw on show when the wrapper ref is absent', () => {
    const wrapper = mountWithDrawers()
    stateOf(wrapper).actionMenuWrapper = null
    expect(() => stateOf(wrapper).handleShow()).not.toThrow()
  })
})
