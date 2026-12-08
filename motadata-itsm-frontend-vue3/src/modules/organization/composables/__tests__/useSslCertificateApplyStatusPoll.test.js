import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useSslCertificateApplyStatusPoll } from '../useSslCertificateApplyStatusPoll'

const getStatus = vi.fn()

vi.mock('../../ssl-certificate-api', () => ({
  getSslCertificateApplyStatusApi: (...args) => getStatus(...args),
}))

const poll = () => useSslCertificateApplyStatusPoll({ intervalMs: 1000, maxConsecutiveFailures: 3 })

describe('useSslCertificateApplyStatusPoll', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    getStatus.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps polling while the apply is still running', async () => {
    getStatus.mockResolvedValue({ state: 'applying', services: [] })
    const { polling, start } = poll()

    start('abc')
    await vi.advanceTimersByTimeAsync(3000)

    expect(polling.value).toBe(true)
    expect(getStatus.mock.calls.length).toBeGreaterThan(1)
  })

  it('stops as soon as the apply reaches a terminal state', async () => {
    getStatus.mockResolvedValue({ state: 'success', services: [] })
    const { polling, status, start } = poll()

    start('abc')
    await vi.advanceTimersByTimeAsync(0)

    expect(polling.value).toBe(false)
    expect(status.value.state).toBe('success')

    const callsWhenStopped = getStatus.mock.calls.length
    await vi.advanceTimersByTimeAsync(5000)
    expect(getStatus.mock.calls).toHaveLength(callsWhenStopped)
  })

  it('treats partial as terminal — the certificate is live on at least one service', async () => {
    getStatus.mockResolvedValue({ state: 'partial', services: [] })
    const { polling, status, start } = poll()

    start('abc')
    await vi.advanceTimersByTimeAsync(0)

    expect(polling.value).toBe(false)
    expect(status.value.state).toBe('partial')
  })

  it('reports expiry and stops when the apply is no longer known', async () => {
    getStatus.mockResolvedValue(null)
    const { polling, expired, start } = poll()

    start('abc')
    await vi.advanceTimersByTimeAsync(0)

    expect(expired.value).toBe(true)
    expect(polling.value).toBe(false)
  })

  it('gives up after repeated request failures instead of polling forever', async () => {
    getStatus.mockRejectedValue(new Error('network down'))
    const { polling, pollError, start } = poll()

    start('abc')
    await vi.advanceTimersByTimeAsync(3000)

    expect(pollError.value).toBe(true)
    expect(polling.value).toBe(false)
  })

  // The api layer throws synchronously for some failures. Before the fix that escaped `start`
  // before it scheduled the interval, leaving polling true with no timer — the modal hides its
  // close button while polling, so the user was stuck on "applying" with no way out.
  it('does not wedge when the very first request throws synchronously', async () => {
    getStatus.mockImplementation(() => {
      throw new Error('Permission Denied')
    })
    const { polling, pollError, start } = poll()

    expect(() => start('abc')).not.toThrow()

    await vi.advanceTimersByTimeAsync(3000)

    expect(pollError.value).toBe(true)
    expect(polling.value).toBe(false)
  })

  it('recovers on a later poll when only the first request throws synchronously', async () => {
    getStatus
      .mockImplementationOnce(() => {
        throw new Error('Permission Denied')
      })
      .mockResolvedValue({ state: 'success', services: [] })
    const { polling, status, pollError, start } = poll()

    start('abc')
    await vi.advanceTimersByTimeAsync(2000)

    expect(status.value.state).toBe('success')
    expect(pollError.value).toBe(false)
    expect(polling.value).toBe(false)
  })

  it('restarts cleanly for a retry, clearing the previous failure state', async () => {
    getStatus.mockRejectedValue(new Error('network down'))
    const { polling, pollError, start } = poll()

    start('abc')
    await vi.advanceTimersByTimeAsync(3000)
    expect(pollError.value).toBe(true)

    getStatus.mockReset()
    getStatus.mockResolvedValue({ state: 'applying', services: [] })
    start('def')
    await vi.advanceTimersByTimeAsync(0)

    expect(pollError.value).toBe(false)
    expect(polling.value).toBe(true)
    expect(getStatus).toHaveBeenLastCalledWith('def')
  })
})
