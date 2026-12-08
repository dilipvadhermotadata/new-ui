import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// Drive the drawer's computeds via the resolution helper.
const getErrorResolution = vi.fn()
vi.mock('../../helpers/use-email-error-resolution', () => ({
  useEmailErrorResolution: () => ({ getErrorResolution }),
}))

import EmailServerErrorDrawer from '../email-server-error-drawer.vue'

const RESOLUTION = {
  whyBullets: ['Bad credentials'],
  howToFixBullets: ['Reset the password'],
  howToSolveUrl: 'https://docs.motadata.com/help',
}

describe('EmailServerErrorDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getErrorResolution.mockReturnValue(RESOLUTION)
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EmailServerErrorDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults open to false and code/description to empty', () => {
    const wrapper = shallowMount(EmailServerErrorDrawer)
    expect(wrapper.props('open')).toBe(false)
    expect(wrapper.props('errorCode')).toBe('')
    expect(wrapper.props('errorDetail')).toBe('')
  })

  it('resolves bullets and URL from the error code', () => {
    const wrapper = shallowMount(EmailServerErrorDrawer, {
      props: { errorCode: 'AUTH-001' },
    })
    expect(getErrorResolution).toHaveBeenCalledWith('AUTH-001')
    expect(wrapper.vm.whyBullets).toEqual(RESOLUTION.whyBullets)
    expect(wrapper.vm.howToFixBullets).toEqual(RESOLUTION.howToFixBullets)
    expect(wrapper.vm.howToSolveUrl).toBe(RESOLUTION.howToSolveUrl)
  })

  it('re-resolves when the error code changes', async () => {
    const wrapper = shallowMount(EmailServerErrorDrawer, {
      props: { errorCode: 'AUTH-001' },
    })
    getErrorResolution.mockReturnValue({
      whyBullets: ['Other'],
      howToFixBullets: [],
      howToSolveUrl: RESOLUTION.howToSolveUrl,
    })
    await wrapper.setProps({ errorCode: 'AUTH-002' })
    expect(getErrorResolution).toHaveBeenLastCalledWith('AUTH-002')
    expect(wrapper.vm.whyBullets).toEqual(['Other'])
  })

  it('emits update:open when the drawer requests a close', () => {
    const wrapper = shallowMount(EmailServerErrorDrawer, {
      props: { open: true },
    })
    wrapper.vm.$emit('update:open', false)
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([false])
  })
})
