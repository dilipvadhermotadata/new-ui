import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: {
      value: [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ],
    },
    // the real FlotoUserAvatar resolves each id through this during setup
    technician: { value: (id) => ({ id, name: `User${id}` }) },
  }),
}))

const mockGetUsersApi = vi.fn()
vi.mock('@modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
  getGlobalUserApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

import UsersAvatarList from '@components/users-avatar-list.vue'

const stubs = {
  MTooltip: {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  },
}

describe('UsersAvatarList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) =>
    mount(UsersAvatarList, { props: { users: [], ...props }, global: { stubs } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('loads users from technician store', async () => {
    const w = wrap({ users: [1, 2] })
    await flushPromises()
    expect(w.vm.$.setupState.fullUsers).toHaveLength(2)
  })

  it('shows overflow when users exceed maxUsers', async () => {
    const w = wrap({ users: [1, 2, 1, 2, 1], maxUsers: 3 })
    await flushPromises()
    expect(w.text()).toContain('+')
  })

  it('no overflow within maxUsers', async () => {
    const w = wrap({ users: [1, 2], maxUsers: 4 })
    await flushPromises()
    expect(w.text()).not.toContain('+')
  })

  it('falls back to API for unknown users', async () => {
    mockGetUsersApi.mockResolvedValueOnce({
      items: [{ id: 99, name: 'Ext', text: 'External' }],
    })
    wrap({ users: [99] })
    await vi.waitFor(() => expect(mockGetUsersApi).toHaveBeenCalled())
  })

  it('reloads on users prop change', async () => {
    const w = wrap({ users: [1] })
    await flushPromises()
    expect(w.vm.$.setupState.fullUsers).toHaveLength(1)

    await w.setProps({ users: [1, 2] })
    await flushPromises()
    expect(w.vm.$.setupState.fullUsers).toHaveLength(2)
  })

  it('handles API error gracefully', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetUsersApi.mockRejectedValueOnce(new Error('fail'))
    wrap({ users: [99] })
    await vi.waitFor(() => expect(spy).toHaveBeenCalled())
    spy.mockRestore()
  })
})
// Bug 50370 — the remaining-count badge must survive Ant Avatar's icon-over-slot
// precedence. The label renders as "<count> +".
// Mounts the REAL FlotoUserAvatar, MAvatar and a-avatar; stubbing any of them
// hides the bug (which is why the suite above stayed green while it was broken).
import FlotoUserAvatar from '@components/_base-user-avatar.vue'
import MAvatar from '@ui/components/Avatar/Avatar.vue'

// text() normalises the template's spacing, so compare without whitespace
const squash = (t) => t.replace(/\s/g, '')

describe('UsersAvatarList overflow badge (Bug 50370)', () => {
  const wrapReal = (props = {}) =>
    mount(UsersAvatarList, {
      props: { users: [], ...props },
      global: {
        components: { FlotoUserAvatar, MAvatar },
        stubs: {
          FlotoUserAvatar,
          MAvatar,
          MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /></div>' },
        },
      },
    })

  it('renders the remaining count for a 7-member group', async () => {
    const w = wrapReal({ users: [1, 2, 1, 2, 1, 2, 1] })
    await flushPromises()
    expect(squash(w.text())).toContain('3+')
  })

  it('renders the count inside an avatar-string, not an empty icon avatar', async () => {
    const w = wrapReal({ users: [1, 2, 1, 2, 1, 2, 1] })
    await flushPromises()
    const badge = w.findAll('.ant-avatar').at(-1)
    expect(badge.classes()).not.toContain('ant-avatar-icon')
    expect(squash(badge.find('.ant-avatar-string').text())).toBe('3+')
  })

  it('renders 6 remaining for the Network Operations Group case', async () => {
    const w = wrapReal({ users: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2] })
    await flushPromises()
    expect(squash(w.text())).toContain('6+')
  })

  it('respects a custom maxUsers when counting the overflow', async () => {
    const w = wrapReal({ users: [1, 2, 1, 2, 1], maxUsers: 2 })
    await flushPromises()
    expect(squash(w.text())).toContain('3+')
  })

  it('renders no badge when the group fits within maxUsers', async () => {
    const w = wrapReal({ users: [1, 2] })
    await flushPromises()
    expect(w.text()).not.toContain('+')
    expect(w.find('.ant-avatar-string').exists()).toBe(false)
  })
})
