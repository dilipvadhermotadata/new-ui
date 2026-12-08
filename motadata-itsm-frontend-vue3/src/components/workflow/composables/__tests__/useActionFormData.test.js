/**
 * Test type: Unit (composable)
 * Covers: the actions[0] proxy shared by the action drawers. The write side is
 * the node's save path, so the emitted payload is asserted exactly.
 */
import { describe, it, expect, vi } from 'vitest'
import { reactive } from 'vue'
import { useActionFormData } from '../useActionFormData'

const propsWith = (modelValue) => ({ modelValue })
const BASE = { actionType: 'email', serverActionType: 'EmailAction' }

describe('useActionFormData — read', () => {
  it('reads the single configured action', () => {
    const f = useActionFormData(propsWith({ actions: [{ subject: 'Hi' }] }), vi.fn(), BASE)
    expect(f.value).toEqual({ subject: 'Hi' })
  })

  it('falls back to {} when there is no action yet', () => {
    expect(useActionFormData(propsWith({ actions: [] }), vi.fn(), BASE).value).toEqual({})
  })

  it('survives a modelValue with no actions key at all', () => {
    // several drawers wrote props.modelValue.actions[0], which threw here
    expect(useActionFormData(propsWith({}), vi.fn(), BASE).value).toEqual({})
    expect(useActionFormData(propsWith(undefined), vi.fn(), BASE).value).toEqual({})
  })

  it('honours a non-empty fallback', () => {
    const f = useActionFormData(propsWith({ actions: [] }), vi.fn(), {
      ...BASE,
      fallback: () => ({ emails: [], subject: '' }),
    })
    expect(f.value).toEqual({ emails: [], subject: '' })
  })

  it('gives each caller a fresh fallback, never a shared object', () => {
    const cfg = { ...BASE, fallback: () => ({ groups: [] }) }
    const a = useActionFormData(propsWith({}), vi.fn(), cfg)
    const b = useActionFormData(propsWith({}), vi.fn(), cfg)
    expect(a.value).not.toBe(b.value)
  })
})

describe('useActionFormData — write (the save path)', () => {
  it('wraps the value in a one-element actions array with both type stamps', () => {
    const emit = vi.fn()
    const f = useActionFormData(propsWith({ actions: [] }), emit, {
      ...BASE,
      action: () => 'send_an_email',
    })

    f.value = { subject: 'Hi' }

    expect(emit).toHaveBeenCalledWith('update:modelValue', {
      actions: [{ subject: 'Hi', actionType: 'email', action: 'send_an_email' }],
      actionType: 'EmailAction',
    })
  })

  it('omits the action key entirely when no resolver is given', () => {
    const emit = vi.fn()
    const f = useActionFormData(propsWith({}), emit, {
      actionType: 'warranty',
      serverActionType: 'WarrantySyncAction',
    })

    f.value = { assetId: 3 }

    // two drawers never wrote an `action` key; emitting action: undefined would
    // add a key the server never received before
    expect(emit.mock.calls[0][1].actions[0]).not.toHaveProperty('action')
    expect(emit.mock.calls[0][1]).toEqual({
      actions: [{ assetId: 3, actionType: 'warranty' }],
      actionType: 'WarrantySyncAction',
    })
  })

  it('resolves function-valued type stamps on every write', () => {
    // announcement-action-node picks announcement vs announcement_state per node
    const emit = vi.fn()
    let toggle = false
    const f = useActionFormData(propsWith({ actions: [] }), emit, {
      actionType: () => (toggle ? 'announcement_state' : 'announcement'),
      serverActionType: () => (toggle ? 'AnnouncementStateAction' : 'AnnouncementAction'),
    })

    f.value = {}
    toggle = true
    f.value = { objectId: 7 }

    expect(emit.mock.calls[0][1]).toEqual({
      actions: [{ actionType: 'announcement' }],
      actionType: 'AnnouncementAction',
    })
    expect(emit.mock.calls[1][1]).toEqual({
      actions: [{ objectId: 7, actionType: 'announcement_state' }],
      actionType: 'AnnouncementStateAction',
    })
  })

  it('merges extra keys some drawers stamp on the action', () => {
    const emit = vi.fn()
    const f = useActionFormData(propsWith({}), emit, {
      actionType: 'get_record',
      serverActionType: 'GetRecordAction',
      action: () => 'get_record',
      extra: () => ({ model: 'request' }),
    })

    f.value = { qualifications: {} }

    expect(emit.mock.calls[0][1].actions[0]).toEqual({
      qualifications: {},
      actionType: 'get_record',
      action: 'get_record',
      model: 'request',
    })
  })

  it('drops sibling modelValue keys by default, as most drawers did', () => {
    const emit = vi.fn()
    const f = useActionFormData(propsWith({ actions: [], keepMe: 1 }), emit, BASE)

    f.value = { subject: 'Hi' }

    expect(emit.mock.calls[0][1]).not.toHaveProperty('keepMe')
  })

  it('preserves sibling modelValue keys when the drawer relied on that', () => {
    const emit = vi.fn()
    const f = useActionFormData(propsWith({ actions: [], assetTypeId: 9 }), emit, {
      ...BASE,
      preserveModel: true,
    })

    f.value = { subject: 'Hi' }

    expect(emit.mock.calls[0][1].assetTypeId).toBe(9)
  })

  it('lets the stamped types win over the same keys in the edited value', () => {
    const emit = vi.fn()
    const f = useActionFormData(propsWith({}), emit, BASE)

    f.value = { actionType: 'stale' }

    expect(emit.mock.calls[0][1].actions[0].actionType).toBe('email')
  })

  it('never mutates the incoming modelValue', () => {
    const modelValue = { actions: [{ subject: 'old' }] }
    const emit = vi.fn()
    const f = useActionFormData(propsWith(modelValue), emit, BASE)

    f.value = { subject: 'new' }

    expect(modelValue).toEqual({ actions: [{ subject: 'old' }] })
  })

  it('tracks a later modelValue', () => {
    const props = reactive({ modelValue: { actions: [{ subject: 'first' }] } })
    const f = useActionFormData(props, vi.fn(), BASE)
    expect(f.value.subject).toBe('first')

    props.modelValue = { actions: [{ subject: 'second' }] }
    expect(f.value.subject).toBe('second')
  })
})
