import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const h = vi.hoisted(() => ({
  auth: {},
  pref: {},
  msp: {},
  cxo: { value: false },
  route: { name: 'dashboard' },
  router: { replace: vi.fn(), push: vi.fn() },
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ ...h.router, currentRoute: { value: h.route } }),
}))
vi.mock('@utils/emitter', () => ({ default: { emit: vi.fn() } }))
vi.mock('@utils/auth', () => ({ isCxoTechnician: () => h.cxo.value }))
vi.mock('@utils/id', () => ({ generateId: () => 'g1' }))
vi.mock('@state/auth/authStore', () => ({ useAuthStore: () => h.auth }))
vi.mock('@state/preference/preferenceStore', () => ({ usePreferenceStore: () => h.pref }))
vi.mock('@state/msp-config/mspConfigStore', () => ({ useMspConfigStore: () => h.msp }))
vi.mock('@state/license/licenseStore', () => ({ useLicenseStore: () => ({}) }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m) => ({ name: m }) }),
}))
vi.mock('../user-profile.vue', () => ({
  default: {
    name: 'UserProfile',
    emits: ['trigger'],
    template: '<div class="user-profile"><slot name="trigger" :open="() => {}" /></div>',
  },
}))

import Bus from '@utils/emitter'
import UserDropdown from '../user-dropdown.vue'

const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['open'],
    emits: ['show', 'hide', 'update:open'],
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MDivider: true,
  MIcon: { props: ['name'], template: '<i :class="`icon-${name}`" />' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  FlotoUserAvatar: true,
  FlotoAnchorLink: {
    emits: ['click'],
    template: '<a class="anchor" @click="$emit(\'click\')"><slot /></a>',
  },
  FlotoLink: { props: ['to'], template: '<div class="link"><slot /></div>' },
  MRadioGroup: {
    name: 'MRadioGroup',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    template: '<div class="radio" />',
  },
}

let wrapper
const mountIt = (props = {}) => {
  wrapper = mount(UserDropdown, { props, global: { stubs } })
  return wrapper
}
const anchorByText = (text) => wrapper.findAll('a.anchor').find((a) => a.text().includes(text))

beforeEach(() => {
  vi.clearAllMocks()
  h.cxo.value = false
  h.route.name = 'dashboard'
  h.auth = {
    user: { name: 'Jo', email: 'jo@x.com', userType: 'technician', superAdminRole: false },
    isPortalLogin: false,
    logout: vi.fn(),
  }
  h.pref = { theme: 'light_theme', updatePreference: vi.fn() }
  h.msp = { mspPortal: false }
})

afterEach(() => wrapper?.unmount())

describe('UserDropdown behavior', () => {
  it('renders nothing without a user', () => {
    h.auth.user = null
    expect(mountIt().find('.user-name').exists()).toBe(false)
  })

  it.each([
    [{ email: 'jo@x.com', userLogOnName: 'jo' }, 'jo@x.com'],
    [{ email: '', userLogOnName: 'jo.logon' }, 'jo.logon'],
  ])('shows email or falls back to logon name %#', (extra, expected) => {
    h.auth.user = { ...h.auth.user, ...extra }
    expect(mountIt().find('.user-email').text()).toContain(expected)
  })

  it('shows the user name', () => {
    expect(mountIt().find('.user-name').text()).toBe('Jo')
  })

  it.each([
    [false, true],
    [true, false],
  ])('cxo technician=%s -> my profile shown=%s', (cxo, shown) => {
    h.cxo.value = cxo
    expect(mountIt().find('.user-profile').exists()).toBe(shown)
  })

  it.each([
    [false, true, true],
    [false, false, false],
    [true, true, false],
  ])('product guide: portal=%s superAdmin=%s -> %s', (portal, sa, shown) => {
    h.auth.isPortalLogin = portal
    h.auth.user.superAdminRole = sa
    expect(mountIt().text().includes('product_guide')).toBe(shown)
  })

  it('hides popover via product guide click', async () => {
    h.auth.user.superAdminRole = true
    mountIt()
    wrapper.vm.$.setupState.isPopoverOpen = true
    await wrapper.find('.link div').trigger('click')
    expect(wrapper.vm.$.setupState.isPopoverOpen).toBe(false)
  })

  it.each([
    ['technician', false, false, true, 'support_portal'],
    ['technician', false, true, true, 'technician_portal'],
    ['technician', true, false, false, null],
    ['requester', false, false, false, null],
  ])(
    'portal switch: type=%s msp=%s portalLogin=%s -> shown=%s',
    (type, msp, portal, shown, label) => {
      h.auth.user.userType = type
      h.msp.mspPortal = msp
      h.auth.isPortalLogin = portal
      mountIt()
      expect(wrapper.text().includes('view')).toBe(shown)
      if (label) expect(wrapper.text()).toContain(label)
    }
  )

  it.each([
    [false, 'support-portal'],
    [true, 'dashboard'],
  ])('switching portal (inside=%s) emits and navigates to %s', (inside, target) => {
    h.auth.isPortalLogin = inside
    mountIt()
    anchorByText('view').trigger('click')
    expect(Bus.emit).toHaveBeenCalledWith('portal:switch')
    expect(h.router.push).toHaveBeenCalledWith({ name: target })
  })

  it('changing theme radio persists the preference', () => {
    mountIt()
    wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'dark_theme')
    expect(h.pref.updatePreference).toHaveBeenCalledWith({ theme: 'dark_theme' })
  })

  it('offers light and dark options bound to the current theme', () => {
    mountIt()
    const radio = wrapper.findComponent({ name: 'MRadioGroup' })
    expect(radio.props('modelValue')).toBe('light_theme')
    expect(radio.props('options').map((o) => o.value)).toEqual(['light_theme', 'dark_theme'])
  })

  it.each([
    ['dashboard', 1],
    ['support-portal', 0],
  ])('logout from route %s: replace called %s times', (name, calls) => {
    h.route.name = name
    mountIt()
    anchorByText('logout').trigger('click')
    expect(h.auth.logout).toHaveBeenCalled()
    expect(Bus.emit).toHaveBeenCalledWith('auth:logout', h.auth.user)
    expect(h.router.replace).toHaveBeenCalledTimes(calls)
    if (calls) expect(h.router.replace).toHaveBeenCalledWith({ name: 'support-portal' })
  })

  describe('popup manager registration', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    const mountWith = (popupManagerData) => {
      wrapper = mount(UserDropdown, {
        global: { stubs, provide: { popupContext: { popupManagerData } } },
      })
      return wrapper.findComponent({ name: 'MPopover' })
    }

    it('registers on show into a plain array and removes on hide', async () => {
      const data = []
      const pop = mountWith(data)
      pop.vm.$emit('show')
      vi.advanceTimersByTime(200)
      expect(data).toHaveLength(1)
      expect(Object.keys(data[0])[0]).toBe('popover-g1')

      pop.vm.$emit('show')
      vi.advanceTimersByTime(200)
      expect(data).toHaveLength(1)

      pop.vm.$emit('hide')
      expect(data).toHaveLength(0)
    })

    it('registers into a ref-backed list and hide callback closes the popover', () => {
      const data = ref([])
      const pop = mountWith(data)
      pop.vm.$emit('show')
      vi.advanceTimersByTime(200)
      expect(data.value).toHaveLength(1)

      data.value[0]['popover-g1']()
      expect(wrapper.vm.$.setupState.isPopoverOpen).toBe(false)
      expect(data.value).toHaveLength(0)
    })

    it('hide leaves unrelated entries alone', () => {
      const data = [{ 'popover-other': () => {} }]
      const pop = mountWith(data)
      pop.vm.$emit('hide')
      expect(data).toHaveLength(1)
    })
  })
})
