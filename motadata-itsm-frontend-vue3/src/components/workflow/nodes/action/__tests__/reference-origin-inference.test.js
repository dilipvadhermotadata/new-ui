/**
 * Test type: Regression (reported defect, extended to siblings)
 * Covers: a saved reference reopening on the Direct tab as a raw
 * $.ReferenceValueRest token, in every input that infers its own origin type.
 */
import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import EmailActionInput from '../email-action/email-action-input.vue'
import SmsActionInput from '../sms-action/sms-action-input.vue'
import WatcherActionInput from '../watcher-action/watcher-action-input.vue'
import CreateTaskActionInput from '../task-action/create-task-action-input.vue'

const REF = '$.ReferenceValueRest.{{node-1.requester.email}}'

// Array-valued pickers whose <field>ValueOriginType is NOT persisted by the
// transform layer. Each of these fails on the old `typeof value === 'string'`
// probe, which an array can never satisfy.
const BROKEN = [
  { name: 'email technicianGroups', C: EmailActionInput, field: 'technicianGroups' },
  { name: 'sms technicianGroups', C: SmsActionInput, field: 'technicianGroups' },
  { name: 'watcher technicians', C: WatcherActionInput, field: 'technicians' },
  { name: 'watcher technicianGroups', C: WatcherActionInput, field: 'technicianGroups' },
]

// Single-value ids: a reference arrives as a bare string, so these already
// worked. Kept as guards -- they would break the same way if the reference
// selector ever array-wraps a single value, as it does under multi-value operators.
const GUARDED = [
  { name: 'task groupId', C: CreateTaskActionInput, field: 'groupId' },
  { name: 'task technicianId', C: CreateTaskActionInput, field: 'technicianId' },
]

describe('array-valued pickers reopen a saved reference on the Reference tab', () => {
  for (const { name, C, field } of BROKEN) {
    it(`${name}: array-wrapped reference, no persisted flag`, () => {
      const w = shallowMountWithPlugins(C, { props: { modelValue: { [field]: [REF] } } })
      expect(w.vm[`${field}ValueOriginType`]).toBe('reference')
    })

    it(`${name}: ordinary value still reads as direct`, () => {
      const w = shallowMountWithPlugins(C, { props: { modelValue: { [field]: [7] } } })
      expect(w.vm[`${field}ValueOriginType`]).toBe('direct')
    })

    it(`${name}: a persisted origin wins over a reference-looking value`, () => {
      // these fields stored an explicit origin before shared inference existed;
      // the value sniff must not override it
      const w = shallowMountWithPlugins(C, {
        props: {
          modelValue: { [field]: [REF], [`${field}ValueOriginType`]: 'direct' },
          useEmail: true,
          useEmailContent: false,
        },
      })
      expect(w.vm[`${field}ValueOriginType`]).toBe('direct')
    })

    it(`${name}: an expression token resolves to direct, never expression`, () => {
      // the combo passes hidden-types=['expression'] and renders no expression
      // slot -- resolving to 'expression' would blank the field entirely
      const w = shallowMountWithPlugins(C, {
        props: {
          modelValue: { [field]: ['$.ExpressionValueRest.abc-123'] },
          useEmail: true,
          useEmailContent: false,
        },
      })
      expect(w.vm[`${field}ValueOriginType`]).toBe('direct')
    })

    it(`${name}: an explicit persisted flag is still honoured`, () => {
      const w = shallowMountWithPlugins(C, {
        props: { modelValue: { [field]: [], [`${field}ValueOriginType`]: 'reference' } },
      })
      expect(w.vm[`${field}ValueOriginType`]).toBe('reference')
    })
  }
})

describe('single-value id fields keep resolving their origin', () => {
  for (const { name, C, field } of GUARDED) {
    it(`${name}: bare-string reference`, () => {
      const w = shallowMountWithPlugins(C, { props: { modelValue: { [field]: REF } } })
      expect(w.vm[`${field}ValueOriginType`]).toBe('reference')
    })

    it(`${name}: array-wrapped reference (would regress without the helper)`, () => {
      const w = shallowMountWithPlugins(C, { props: { modelValue: { [field]: [REF] } } })
      expect(w.vm[`${field}ValueOriginType`]).toBe('reference')
    })

    it(`${name}: ordinary id reads as direct`, () => {
      const w = shallowMountWithPlugins(C, { props: { modelValue: { [field]: 7 } } })
      expect(w.vm[`${field}ValueOriginType`]).toBe('direct')
    })
  }
})
