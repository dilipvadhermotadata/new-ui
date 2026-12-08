import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const routerPush = vi.hoisted(() => vi.fn())
const currentRoute = vi.hoisted(() => ({ query: {} }))
const isPortalLogin = vi.hoisted(() => ({ value: false }))
const getModuleRoute = vi.hoisted(() => vi.fn((name) => ({ name })))
const onGoToHomeButtonClick = vi.hoisted(() => vi.fn(() => Promise.resolve()))
const displayMessage = vi.hoisted(() => vi.fn())

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
  useRoute: () => currentRoute,
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isPortalLogin }) }))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))
vi.mock('@/js/static-page-script', () => ({
  onGoToHomeButtonClick,
  displayMessage,
  elementIDs: { API_SUCESS_MSG: 'api-success', API_ERROR_MSG: 'api-error' },
}))

import Custom200 from '../../_200/custom-200.vue'

const mountPage = (props = {}) => mount(Custom200, { props })

describe('custom-200.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    currentRoute.query = {}
    isPortalLogin.value = false
    onGoToHomeButtonClick.mockResolvedValue()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the branded markup it is handed', () => {
    const wrapper = mountPage({ pageContent: '<h1 class="branded">Sorry</h1>' })
    expect(wrapper.find('h1.branded').text()).toBe('Sorry')
  })

  it('renders nothing when there is no branded markup', () => {
    expect(mountPage().text()).toBe('')
  })

  it('waits before redirecting, so the branded page is actually seen', () => {
    mountPage({ pageContent: '<p>x</p>' })

    vi.advanceTimersByTime(1999)
    expect(onGoToHomeButtonClick).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onGoToHomeButtonClick).toHaveBeenCalledTimes(1)
  })

  it('sends a signed-in technician home to the dashboard', async () => {
    isPortalLogin.value = false
    mountPage({ pageContent: '<p>x</p>' })

    vi.advanceTimersByTime(2000)
    await vi.waitFor(() => expect(routerPush).toHaveBeenCalled())

    expect(getModuleRoute).toHaveBeenCalledWith('dashboard')
    expect(routerPush).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('sends a portal user back to the support portal instead', async () => {
    isPortalLogin.value = true
    mountPage({ pageContent: '<p>x</p>' })

    vi.advanceTimersByTime(2000)
    await vi.waitFor(() => expect(routerPush).toHaveBeenCalled())

    expect(routerPush).toHaveBeenCalledWith({ name: 'support-portal' })
  })

  it('does not redirect until the home-button handler settles', () => {
    onGoToHomeButtonClick.mockReturnValue(new Promise(() => {}))
    mountPage({ pageContent: '<p>x</p>' })

    vi.advanceTimersByTime(2000)

    expect(routerPush).not.toHaveBeenCalled()
  })

  it('surfaces a url message in the branded page', () => {
    currentRoute.query = { message: 'All done' }
    mountPage({ pageContent: '<p>x</p>' })

    vi.advanceTimersByTime(2000)

    expect(displayMessage).toHaveBeenCalledWith('All done', 'api-success')
  })

  it('shows no message when the url carries none', () => {
    mountPage({ pageContent: '<p>x</p>' })

    vi.advanceTimersByTime(2000)

    expect(displayMessage).not.toHaveBeenCalled()
  })
})
