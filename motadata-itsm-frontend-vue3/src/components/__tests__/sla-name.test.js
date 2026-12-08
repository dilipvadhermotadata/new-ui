import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetSlaApi = vi.fn()

vi.mock('@modules/sla/sla-api', () => ({
  getSlaApi: (...args) => mockGetSlaApi(...args),
}))

import SlaName from '@components/sla-name.vue'

describe('SlaName', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(SlaName, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('displays --- when no slaId is provided', () => {
    const wrapper = mount(SlaName, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('fetches SLA data when slaId is provided', async () => {
    mockGetSlaApi.mockResolvedValueOnce({ name: 'Gold SLA', archived: false })

    const wrapper = mount(SlaName, {
      props: { slaId: 1, moduleName: 'request' },
    })
    await vi.waitFor(() => {
      expect(mockGetSlaApi).toHaveBeenCalledWith('request', 1, {
        params: { archived: true },
      })
    })
  })

  it('displays SLA name after fetch', async () => {
    mockGetSlaApi.mockResolvedValueOnce({ name: 'Gold SLA', archived: false })

    const wrapper = mount(SlaName, {
      props: { slaId: 1, moduleName: 'request' },
    })
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Gold SLA')
    })
  })

  it('shows (archived) suffix for archived SLA', async () => {
    mockGetSlaApi.mockResolvedValueOnce({ name: 'Old SLA', archived: true })

    const wrapper = mount(SlaName, {
      props: { slaId: 2, moduleName: 'request' },
    })
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Old SLA')
      expect(wrapper.text()).toContain('(archived)')
    })
  })

  it('re-fetches when slaId changes', async () => {
    mockGetSlaApi.mockResolvedValue({ name: 'SLA 1', archived: false })

    const wrapper = mount(SlaName, {
      props: { slaId: 1, moduleName: 'request' },
    })
    await vi.waitFor(() => expect(mockGetSlaApi).toHaveBeenCalledTimes(1))

    mockGetSlaApi.mockResolvedValueOnce({ name: 'SLA 2', archived: false })
    await wrapper.setProps({ slaId: 2 })

    await vi.waitFor(() => expect(mockGetSlaApi).toHaveBeenCalledTimes(2))
  })

  it('clears sla data when slaId becomes undefined', async () => {
    mockGetSlaApi.mockResolvedValueOnce({ name: 'SLA 1', archived: false })

    const wrapper = mount(SlaName, {
      props: { slaId: 1, moduleName: 'request' },
    })
    await vi.waitFor(() => expect(wrapper.text()).toContain('SLA 1'))

    await wrapper.setProps({ slaId: undefined })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('---')
  })

  it('handles API errors gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetSlaApi.mockRejectedValueOnce(new Error('Network error'))

    const wrapper = mount(SlaName, {
      props: { slaId: 1, moduleName: 'request' },
    })
    await vi.waitFor(() => expect(consoleSpy).toHaveBeenCalled())
    expect(wrapper.text()).toContain('---')
    consoleSpy.mockRestore()
  })
})
