import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@/data/ticket', () => ({
  SENTIMENT_CONFIG: {
    positive: { icon: '😊', color: '#52c41a' },
    negative: { icon: '😞', color: '#f5222d' },
    neutral: { icon: '😐', color: '#faad14' },
    common_error: { icon: '⚠️', color: '#ff4d4f' },
    guardrails_violation: { icon: '🛡️', color: '#ff4d4f' },
  },
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  retrySentimentApi: vi.fn().mockResolvedValue({}),
  retrySentimentReasonApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ isEnabled: { value: true } }),
}))

vi.mock('@/constants', () => ({
  default: { AI_SENTIMENT_ANALYSIS: 'ai_sentiment_analysis' },
}))

import SentimentIndicator from '@components/sentiment-indicator.vue'

const stubs = {
  MPopover: {
    name: 'MPopover',
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
  MTooltip: {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  },
}

describe('SentimentIndicator', () => {
  const wrap = (props = {}) =>
    mount(SentimentIndicator, {
      props: { sentiment: undefined, ...props },
      global: { stubs },
    })

  it('renders nothing when no sentiment', () => {
    const w = wrap()
    expect(w.html()).toContain('<!--v-if-->')
  })

  it('renders when sentiment is provided', () => {
    const w = wrap({ sentiment: 'positive' })
    expect(w.exists()).toBe(true)
    expect(w.text()).toContain('😊')
  })

  it('shows correct icon for negative sentiment', () => {
    const w = wrap({ sentiment: 'negative' })
    expect(w.text()).toContain('😞')
  })

  it('shows correct icon for neutral sentiment', () => {
    const w = wrap({ sentiment: 'neutral' })
    expect(w.text()).toContain('😐')
  })

  it('detects error status for common_error', () => {
    const w = wrap({ sentiment: 'common_error', model: 'request', resourceId: 1 })
    expect(w.vm.$.setupState.isErrorStatus).toBe(true)
  })

  it('detects guardrails_violation as error', () => {
    const w = wrap({ sentiment: 'guardrails_violation', model: 'request', resourceId: 1 })
    expect(w.vm.$.setupState.isGuardrailsViolation).toBe(true)
  })

  it('shows retry button for error status with model and resourceId', () => {
    const w = wrap({ sentiment: 'common_error', model: 'request', resourceId: 1 })
    expect(w.vm.$.setupState.showRetryButton).toBe(true)
  })

  it('does not show retry button without model', () => {
    const w = wrap({ sentiment: 'common_error', resourceId: 1 })
    expect(w.vm.$.setupState.showRetryButton).toBeFalsy()
  })

  it('shows sentiment text for valid sentiment', () => {
    const w = wrap({ sentiment: 'positive' })
    expect(w.vm.$.setupState.displayText).toBe('positive')
  })

  it('shows error message text for error status', () => {
    const w = wrap({ sentiment: 'common_error' })
    expect(w.vm.$.setupState.displayText).toBe('failed_to_generate_sentiment')
  })

  it('shows sentiment reason when provided', () => {
    const w = wrap({ sentiment: 'positive', sentimentReason: 'User was happy' })
    expect(w.text()).toContain('User was happy')
  })

  it('retrying initializes to false', () => {
    const w = wrap({ sentiment: 'positive' })
    expect(w.vm.$.setupState.retrying).toBe(false)
  })

  it('regeneratingReason initializes to false', () => {
    const w = wrap({ sentiment: 'positive' })
    expect(w.vm.$.setupState.regeneratingReason).toBe(false)
  })

  it('isValidSentiment is true for positive sentiment', () => {
    const w = wrap({ sentiment: 'positive' })
    expect(w.vm.$.setupState.isValidSentiment).toBe(true)
  })

  it('isValidSentiment is false for error status', () => {
    const w = wrap({ sentiment: 'common_error' })
    expect(w.vm.$.setupState.isValidSentiment).toBe(false)
  })

  it('sentimentColor returns correct color for positive', () => {
    const w = wrap({ sentiment: 'positive' })
    expect(w.vm.$.setupState.sentimentColor).toBe('#52c41a')
  })

  it('sentimentColor returns neutral color for unknown sentiment', () => {
    const w = wrap({ sentiment: 'unknown_type' })
    expect(w.vm.$.setupState.sentimentColor).toBe('#faad14')
  })

  it('sentimentIcon returns correct icon for negative', () => {
    const w = wrap({ sentiment: 'negative' })
    expect(w.vm.$.setupState.sentimentIcon).toBe('😞')
  })

  it('isErrorStatus is false for valid sentiments', () => {
    const w = wrap({ sentiment: 'positive' })
    expect(w.vm.$.setupState.isErrorStatus).toBe(false)
  })

  it('showRegenerateReasonButton is false when isOverallSentiment is false', () => {
    const w = wrap({
      sentiment: 'positive',
      model: 'request',
      resourceId: 1,
      isTicketClosed: true,
    })
    expect(w.vm.$.setupState.showRegenerateReasonButton).toBe(false)
  })

  it('handleRetrySentiment emits retry-success on success', async () => {
    const { retrySentimentApi } = await import('@/modules/ai-management/ai-management-api')
    const w = wrap({ sentiment: 'common_error', model: 'request', resourceId: 42 })
    await w.vm.$.setupState.handleRetrySentiment()
    expect(retrySentimentApi).toHaveBeenCalledWith('request', 42)
    expect(w.emitted('retry-success')).toBeTruthy()
  })
})
