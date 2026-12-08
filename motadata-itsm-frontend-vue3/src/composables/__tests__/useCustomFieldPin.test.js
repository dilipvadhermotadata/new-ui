import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import {
  CUSTOM_FIELD_PIN_PREFIX,
  customFieldPinKey,
  activeCustomFieldPinKeys,
  provideCustomFieldPin,
  useCustomFieldPin,
} from '../useCustomFieldPin'

describe('customFieldPinKey', () => {
  it('namespaces the field id so it cannot clash with system field keys', () => {
    expect(CUSTOM_FIELD_PIN_PREFIX).toBe('custom:')
    expect(customFieldPinKey({ id: 42 })).toBe('custom:42')
  })
})

describe('activeCustomFieldPinKeys', () => {
  const fields = [
    { id: 1, type: 'text' },
    { id: 2, type: 'section', fields: [{ id: 3 }, { id: 4 }] },
    { id: 5, type: 'section' },
  ]

  it('keeps only pinned keys whose field is rendered, flattening sections', () => {
    expect(activeCustomFieldPinKeys(['custom:1', 'custom:3', 'custom:4'], fields)).toEqual([
      'custom:1',
      'custom:3',
      'custom:4',
    ])
  })

  it('drops stale keys and the section container itself', () => {
    expect(
      activeCustomFieldPinKeys(['custom:3', 'custom:99', 'custom:2', 'custom:5'], fields)
    ).toEqual(['custom:3'])
  })

  it('preserves the stored order', () => {
    expect(activeCustomFieldPinKeys(['custom:4', 'custom:1'], fields)).toEqual([
      'custom:4',
      'custom:1',
    ])
  })

  it('returns nothing when the form has no fields', () => {
    expect(activeCustomFieldPinKeys(['custom:1'], undefined)).toEqual([])
    expect(activeCustomFieldPinKeys(['custom:1'], [])).toEqual([])
  })
})

describe('provideCustomFieldPin / useCustomFieldPin', () => {
  it('hands the provided context to descendants and null to everyone else', () => {
    let seen
    const Child = defineComponent({
      setup() {
        seen = useCustomFieldPin()
        return () => h('i')
      },
    })
    const context = { mode: 'pinned' }
    const Parent = defineComponent({
      setup() {
        provideCustomFieldPin(context)
        return () => h(Child)
      },
    })
    mount(Parent)
    expect(seen).toBe(context)

    mount(Child)
    expect(seen).toBeNull()
  })
})
