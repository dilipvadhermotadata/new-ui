import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@src/modules/it-infrastructure/api/ai-bot-api.js', () => ({
  getMessengerAppConfigApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Slack Config', enabled: true },
      { id: 2, name: 'Teams Config', enabled: false },
    ],
  }),
}))

import MessengerAppConfigPicker from '@components/data-picker/messenger-app-config-picker.vue'

describe('MessengerAppConfigPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(MessengerAppConfigPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('searchable')).toBe(true)
    expect(w.props('asInput')).toBe(true)
    expect(w.props('validateArchivedValue')).toBe(false)
    expect(w.props('multiple')).toBe(false)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('fetches configs on mount', async () => {
    const { getMessengerAppConfigApi } =
      await import('@src/modules/it-infrastructure/api/ai-bot-api.js')
    wrap()
    await flushPromises()
    expect(getMessengerAppConfigApi).toHaveBeenCalled()
  })

  it('maps items with key=id and disabled from enabled flag', async () => {
    const w = wrap()
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Slack Config', disabled: false })
    expect(opts[1]).toMatchObject({ key: 2, text: 'Teams Config', disabled: true })
  })

  it('internalValue getter returns modelValue', () => {
    const w = wrap({ modelValue: 1 })
    expect(w.vm.$.setupState.internalValue).toBe(1)
  })
})

describe('MessengerAppConfigPicker on the support portal', () => {
  it('does not fetch technician messenger configs', async () => {
    const { isPortalLogin } = await import('@/utils/auth')
    const { getMessengerAppConfigApi } =
      await import('@src/modules/it-infrastructure/api/ai-bot-api.js')
    getMessengerAppConfigApi.mockClear()
    isPortalLogin.mockReturnValueOnce(true)
    mount(MessengerAppConfigPicker)
    await flushPromises()
    expect(getMessengerAppConfigApi).not.toHaveBeenCalled()
  })
})
