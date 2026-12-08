/**
 * Test type: Unit (composable)
 * Covers: the modelValue field proxy shared by the node drawers.
 */
import { describe, it, expect, vi } from 'vitest'
import { reactive } from 'vue'
import { useModelField, useModelFields } from '../useModelField'

const propsWith = (modelValue) => ({ modelValue })

describe('useModelField', () => {
  it('reads the key off modelValue', () => {
    const field = useModelField(propsWith({ subject: 'Reboot' }), vi.fn(), 'subject')
    expect(field.value).toBe('Reboot')
  })

  it('reads undefined when modelValue is missing entirely', () => {
    const field = useModelField(propsWith(undefined), vi.fn(), 'subject')
    expect(field.value).toBeUndefined()
  })

  it('emits the whole object with the key replaced, preserving siblings', () => {
    const emit = vi.fn()
    const field = useModelField(propsWith({ subject: 'old', groupId: 7 }), emit, 'subject')

    field.value = 'new'

    expect(emit).toHaveBeenCalledWith('update:modelValue', { subject: 'new', groupId: 7 })
  })

  it('emits a fresh object rather than mutating the incoming modelValue', () => {
    const emit = vi.fn()
    const modelValue = { subject: 'old' }
    const field = useModelField(propsWith(modelValue), emit, 'subject')

    field.value = 'new'

    expect(modelValue).toEqual({ subject: 'old' })
    expect(emit.mock.calls[0][1]).not.toBe(modelValue)
  })

  it('writes onto an empty object when modelValue is missing', () => {
    const emit = vi.fn()
    const field = useModelField(propsWith(null), emit, 'subject')

    field.value = 'new'

    expect(emit).toHaveBeenCalledWith('update:modelValue', { subject: 'new' })
  })

  it('merges the extra keys some drawers stamp on every write', () => {
    const emit = vi.fn()
    const field = useModelField(propsWith({ actions: [] }), emit, 'actions', {
      extra: { actionType: 'createRecordAction' },
    })

    field.value = [{ id: 1 }]

    expect(emit).toHaveBeenCalledWith('update:modelValue', {
      actions: [{ id: 1 }],
      actionType: 'createRecordAction',
    })
  })

  it('lets extra override the field when they collide, matching the literal spread order', () => {
    const emit = vi.fn()
    const field = useModelField(propsWith({}), emit, 'actionType', {
      extra: { actionType: 'pinned' },
    })

    field.value = 'ignored'

    expect(emit).toHaveBeenCalledWith('update:modelValue', { actionType: 'pinned' })
  })

  it('stays reactive to a later modelValue', () => {
    // Real component props are reactive; a plain object would let the computed
    // cache its first read forever and the assertion would prove nothing.
    const props = reactive({ modelValue: { subject: 'first' } })
    const field = useModelField(props, vi.fn(), 'subject')
    expect(field.value).toBe('first')

    props.modelValue = { subject: 'second' }
    expect(field.value).toBe('second')
  })
})

describe('fallback', () => {
  it('returns the fallback when the stored value is absent', () => {
    const field = useModelField(propsWith({}), vi.fn(), 'unit', { fallback: 'hours' })
    expect(field.value).toBe('hours')
  })

  it.each([null, ''])('returns the fallback for %p', (stored) => {
    const field = useModelField(propsWith({ unit: stored }), vi.fn(), 'unit', {
      fallback: 'hours',
    })
    expect(field.value).toBe('hours')
  })

  it('does not mask a meaningful falsy value like 0 or false', () => {
    expect(useModelField(propsWith({ n: 0 }), vi.fn(), 'n', { fallback: 9 }).value).toBe(0)
    expect(useModelField(propsWith({ b: false }), vi.fn(), 'b', { fallback: true }).value).toBe(
      false
    )
  })

  it('returns undefined, not the fallback, when no fallback was configured', () => {
    expect(useModelField(propsWith({}), vi.fn(), 'unit').value).toBeUndefined()
  })

  it('writes the real value through, never the fallback', () => {
    const emit = vi.fn()
    const field = useModelField(propsWith({}), emit, 'unit', { fallback: 'hours' })
    field.value = 'minutes'
    expect(emit).toHaveBeenCalledWith('update:modelValue', { unit: 'minutes' })
  })
})

describe('useModelFields', () => {
  it('builds one proxy per key', () => {
    const emit = vi.fn()
    const fields = useModelFields(propsWith({ a: 1, b: 2 }), emit, ['a', 'b'])

    expect(Object.keys(fields)).toEqual(['a', 'b'])
    expect(fields.a.value).toBe(1)

    fields.b.value = 9
    expect(emit).toHaveBeenCalledWith('update:modelValue', { a: 1, b: 9 })
  })

  it('accepts a [key, options] pair alongside plain keys', () => {
    const fields = useModelFields(propsWith({ a: 1 }), vi.fn(), [
      'a',
      ['unit', { fallback: 'hours' }],
    ])
    expect(fields.a.value).toBe(1)
    expect(fields.unit.value).toBe('hours')
  })
})
