import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// base-role-picker.test.js covers rendering; the role load, the four
// role-classification emits and the mandatory default are unreached.

const getRolesApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/modules/roles/roles-api', () => ({ getRolesApi }))

import RolePicker from '../_base-role-picker.vue'

const ADMIN = { id: 1, name: 'Administrator', roleType: 'super_admin' }
const AGENT = { id: 2, name: 'Agent', roleType: 'technician', isDefault: true }
const DASH = { id: 3, name: 'Dashboard Viewer', roleType: 'viewer' }
const REPORT = { id: 4, name: 'Report Viewer', roleType: 'viewer' }

const st = (w) => w.vm.$.setupState

const factory = async (props = {}) => {
  const w = shallowMount(RolePicker, { props })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  getRolesApi.mockResolvedValue({ items: [ADMIN, AGENT, DASH, REPORT] })
})

describe('FlotoRolePicker — loading', () => {
  it('asks for a large page of lightweight roles', async () => {
    await factory()
    expect(getRolesApi).toHaveBeenCalledWith(null, 1000, 0, {
      fullobject: false,
      userType: undefined,
    })
  })

  it('narrows to requester roles when asked', async () => {
    await factory({ isRequester: true })
    expect(getRolesApi.mock.calls[0][3].userType).toBe('requester')
  })

  it('gives each role a picker key', async () => {
    const w = await factory()
    expect(st(w).options.map((o) => o.key)).toEqual([1, 2, 3, 4])
  })

  it('keeps the other role fields alongside the key', async () => {
    const w = await factory()
    expect(st(w).options[0]).toMatchObject({ id: 1, name: 'Administrator' })
  })

  // A caller that already holds the roles can hand them over and skip the call.
  it('uses caller-supplied roles instead of loading', async () => {
    const w = await factory({ roles: [{ id: 9, name: 'Custom' }] })
    expect(getRolesApi).not.toHaveBeenCalled()
    expect(st(w).options.map((o) => o.id)).toEqual([9])
  })

  // Bug 47554: project members tab mounts rows before its roles request resolves.
  it('picks up caller-supplied roles that arrive after mount', async () => {
    const w = await factory({ roles: [], keepUnassigned: true })
    expect(st(w).options.map((o) => o.id)).toEqual([0])
    await w.setProps({
      roles: [
        { id: 5, name: 'Project Manager' },
        { id: 6, name: 'Project Viewer' },
      ],
    })
    expect(st(w).options.map((o) => o.id)).toEqual([0, 5, 6])
    expect(getRolesApi).not.toHaveBeenCalled()
  })

  it('still loads when the caller passes a non-array', async () => {
    const w = await factory({ roles: 'not-an-array' })
    expect(getRolesApi).toHaveBeenCalled()
    expect(st(w).options.map((o) => o.id)).toEqual([1, 2, 3, 4])
  })

  it('degrades to an empty list when the load fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getRolesApi.mockRejectedValue(new Error('boom'))
    const w = await factory()
    expect(st(w).options).toEqual([])
  })
})

describe('FlotoRolePicker — classifying roles for the parent', () => {
  it('reports the super-admin roles', async () => {
    const w = await factory()
    expect(w.emitted('super-admin-role')[0][0]).toEqual([ADMIN])
  })

  it('reports the dashboard viewer role by name', async () => {
    const w = await factory()
    expect(w.emitted('dashboard-viewer-role')[0][0]).toEqual([DASH])
  })

  it('reports the report viewer role by name', async () => {
    const w = await factory()
    expect(w.emitted('report-viewer-role')[0][0]).toEqual([REPORT])
  })

  it('reports empty lists when no role matches', async () => {
    getRolesApi.mockResolvedValue({ items: [AGENT] })
    const w = await factory()
    expect(w.emitted('super-admin-role')[0][0]).toEqual([])
    expect(w.emitted('dashboard-viewer-role')[0][0]).toEqual([])
  })

  it('tolerates a response with no items', async () => {
    getRolesApi.mockResolvedValue({})
    const w = await factory()
    expect(w.emitted('super-admin-role')[0][0]).toEqual([])
  })
})

describe('FlotoRolePicker — the unassigned entry', () => {
  it('offers no unassigned entry by default', async () => {
    const w = await factory()
    expect(st(w).options.find((o) => o.key === 0)).toBeUndefined()
  })

  it('leads with an unassigned entry when asked', async () => {
    const w = await factory({ keepUnassigned: true })
    expect(st(w).options[0]).toMatchObject({ key: 0, id: 0, value: 0, avatar: 'user' })
  })

  it('keeps the real roles after the unassigned entry', async () => {
    const w = await factory({ keepUnassigned: true })
    expect(st(w).options.map((o) => o.id)).toEqual([0, 1, 2, 3, 4])
  })
})

describe('FlotoRolePicker — mandatory default', () => {
  it('prefers the role flagged as default', async () => {
    const w = await factory({ mandatory: true })
    expect(w.emitted('update:modelValue')[0]).toEqual([[2]])
    expect(w.emitted('set-default-value')[0]).toEqual([[2]])
  })

  it('falls back to the first role when none is flagged', async () => {
    getRolesApi.mockResolvedValue({ items: [ADMIN, DASH] })
    const w = await factory({ mandatory: true })
    expect(w.emitted('update:modelValue')[0]).toEqual([[1]])
  })

  it('selects nothing when there are no roles at all', async () => {
    getRolesApi.mockResolvedValue({ items: [] })
    const w = await factory({ mandatory: true })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('leaves an existing selection alone', async () => {
    const w = await factory({ mandatory: true, modelValue: [3] })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('still defaults when the selection is an empty list', async () => {
    const w = await factory({ mandatory: true, modelValue: [] })
    expect(w.emitted('update:modelValue')[0]).toEqual([[2]])
  })

  it('selects nothing when a default is not required', async () => {
    const w = await factory()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoRolePicker — selection', () => {
  it('relays the chosen role and names it for the parent', async () => {
    const w = await factory()
    st(w).handleUpdate([2])
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[2]])
    expect(w.emitted('roleSelected').at(-1)).toEqual([[2]])
  })

  it('relays a cleared selection', async () => {
    const w = await factory()
    st(w).handleUpdate(undefined)
    expect(w.emitted('update:modelValue').at(-1)).toEqual([undefined])
  })
})
