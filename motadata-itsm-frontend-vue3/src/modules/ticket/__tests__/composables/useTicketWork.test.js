import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref, effectScope, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

const getWorkApi = vi.fn()
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: (...args) => getWorkApi(...args),
}))

import { useTicketWork, clearTicketWorkCache } from '@/modules/ticket/composables/useTicketWork'

// The composable registers an onScopeDispose cleanup, so every consumer is run
// inside its own scope — `stop()` stands in for unmounting that consumer.
function consumer(fn) {
  const scope = effectScope()
  const api = scope.run(fn)
  return { ...api, stop: () => scope.stop() }
}

describe('useTicketWork', () => {
  beforeEach(() => {
    getWorkApi.mockReset()
    getWorkApi.mockResolvedValue({ rootCause: { text: 'rc' }, impact: { text: 'i' } })
    clearTicketWorkCache()
  })

  it('fetches the ticket work once and exposes it', async () => {
    const c = consumer(() => useTicketWork('problem', 1))
    expect(c.loading.value).toBe(true)
    await flushPromises()
    expect(getWorkApi).toHaveBeenCalledWith('problem', 1)
    expect(c.work.value.rootCause).toEqual({ text: 'rc' })
    expect(c.loading.value).toBe(false)
  })

  it('serves concurrent consumers of the same ticket from one request', async () => {
    const a = consumer(() => useTicketWork('change', 7))
    const b = consumer(() => useTicketWork('change', 7))
    await flushPromises()
    expect(getWorkApi).toHaveBeenCalledTimes(1)
    expect(b.work.value).toBe(a.work.value)
  })

  it('propagates one consumer write to the others', async () => {
    const a = consumer(() => useTicketWork('change', 7))
    const b = consumer(() => useTicketWork('change', 7))
    await flushPromises()
    a.work.value.impact = { text: 'edited' }
    expect(b.work.value.impact).toEqual({ text: 'edited' })
  })

  it('fetches separately for a different ticket', async () => {
    consumer(() => useTicketWork('change', 7))
    consumer(() => useTicketWork('change', 8))
    await flushPromises()
    expect(getWorkApi).toHaveBeenCalledTimes(2)
  })

  it('refetches after the last consumer goes away — never a stale cross-visit cache', async () => {
    const a = consumer(() => useTicketWork('change', 7))
    const b = consumer(() => useTicketWork('change', 7))
    await flushPromises()
    expect(getWorkApi).toHaveBeenCalledTimes(1)

    a.stop()
    consumer(() => useTicketWork('change', 7))
    expect(getWorkApi).toHaveBeenCalledTimes(1)

    b.stop()
    consumer(() => useTicketWork('change', 7))
    expect(getWorkApi).toHaveBeenCalledTimes(1)
  })

  it('drops the entry once every consumer is gone', async () => {
    const a = consumer(() => useTicketWork('change', 7))
    await flushPromises()
    a.stop()
    consumer(() => useTicketWork('change', 7))
    expect(getWorkApi).toHaveBeenCalledTimes(2)
  })

  it('follows the id when the pane switches tickets without remounting', async () => {
    const id = ref(1)
    const c = consumer(() => useTicketWork('problem', id))
    await flushPromises()
    id.value = 2
    await nextTick()
    expect(getWorkApi).toHaveBeenNthCalledWith(2, 'problem', 2)
    expect(c.loading.value).toBe(true)
  })

  it('skips the fetch entirely when disabled for this module', () => {
    const c = consumer(() => useTicketWork('request', 1, { enabled: () => false }))
    expect(getWorkApi).not.toHaveBeenCalled()
    expect(c.work.value).toEqual({})
    expect(c.loading.value).toBe(false)
  })

  it('leaves the work empty rather than blank-failing when the fetch rejects', async () => {
    getWorkApi.mockRejectedValueOnce(new Error('boom'))
    const c = consumer(() => useTicketWork('problem', 3))
    await flushPromises()
    await flushPromises()
    expect(c.work.value).toEqual({})
    expect(c.loading.value).toBe(false)
  })
})
