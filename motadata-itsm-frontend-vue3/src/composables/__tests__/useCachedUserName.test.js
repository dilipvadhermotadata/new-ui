import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'

// A settable stand-in for the user cache: the composable must react when a
// user lands in the cache after it first asked for the name. Pinia's getter is
// a computed returning a lookup fn; same shape here.
vi.mock('@/state/user/helpers', async () => {
  const { ref } = await import('vue')
  const cachedUser = ref(() => undefined)
  const fetchCachedUser = vi.fn(() => Promise.resolve())
  return {
    useUserCacheComputed: () => ({ cachedUser }),
    useUserCacheMethods: () => ({ fetchCachedUser }),
    __fetchCachedUser: fetchCachedUser,
    __loadUsers: (users) => {
      cachedUser.value = (id) => users.find((u) => u.id === id)
    },
  }
})

import { useCachedUserName } from '../useCachedUserName'
import { __loadUsers, __fetchCachedUser as fetchCachedUser } from '@/state/user/helpers'

describe('useCachedUserName', () => {
  beforeEach(() => {
    fetchCachedUser.mockClear()
    fetchCachedUser.mockImplementation(() => Promise.resolve())
    __loadUsers([])
  })

  it('asks the cache for the user as soon as an id is known', () => {
    useCachedUserName(() => 42)
    expect(fetchCachedUser).toHaveBeenCalledWith(42)
  })

  it('is null until the user lands in the cache, then reads the name', async () => {
    const name = useCachedUserName(() => 42)
    expect(name.value).toBeNull()

    __loadUsers([{ id: 42, name: 'Ravi Shah' }])
    await nextTick()
    expect(name.value).toBe('Ravi Shah')
  })

  it('does not fetch, and stays null, without an id', () => {
    const name = useCachedUserName(() => undefined)
    expect(fetchCachedUser).not.toHaveBeenCalled()
    expect(name.value).toBeNull()
  })

  it('refetches when the id changes and reads the new user', async () => {
    __loadUsers([
      { id: 1, name: 'Author One' },
      { id: 2, name: 'Author Two' },
    ])
    const id = ref(1)
    const name = useCachedUserName(id)
    expect(name.value).toBe('Author One')

    id.value = 2
    await nextTick()
    expect(fetchCachedUser).toHaveBeenLastCalledWith(2)
    expect(name.value).toBe('Author Two')
  })

  it('is null again when the id is cleared', async () => {
    __loadUsers([{ id: 1, name: 'Author One' }])
    const id = ref(1)
    const name = useCachedUserName(id)
    id.value = null
    await nextTick()
    expect(name.value).toBeNull()
    expect(fetchCachedUser).toHaveBeenCalledTimes(1)
  })

  it('accepts a plain ref as well as a getter', () => {
    __loadUsers([{ id: 7, name: 'Plain Ref' }])
    expect(useCachedUserName(ref(7)).value).toBe('Plain Ref')
    expect(useCachedUserName(() => 7).value).toBe('Plain Ref')
  })

  it('swallows a failed fetch so the host never sees an unhandled rejection', async () => {
    fetchCachedUser.mockImplementation(() => Promise.reject(new Error('404')))
    const name = useCachedUserName(() => 99)
    await nextTick()
    await Promise.resolve()
    expect(name.value).toBeNull()
  })
})
