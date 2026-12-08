import { describe, it, expect, vi } from 'vitest'
import { ref, provide, inject } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { AI_CHAT_INJECTION_KEY } from '../../constants/index'

// We test the injection logic directly
describe('useAiChat', () => {
  it('exports useAiChat function', async () => {
    const mod = await import('../useAiChat')
    expect(typeof mod.useAiChat).toBe('function')
  })

  it('exports useAiChatSafe function', async () => {
    const mod = await import('../useAiChat')
    expect(typeof mod.useAiChatSafe).toBe('function')
  })
})
