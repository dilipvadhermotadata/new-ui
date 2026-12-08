/**
 * Test type: Regression (reported defect)
 * Covers: a saved reference for teams/whatsapp/google-chat recipients reopening
 * on the Direct tab as a raw $.ReferenceValueRest token.
 */
import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TeamActionInput from '../team-action-input.vue'
import WhatsAppActionInput from '../whatsapp-action-input.vue'
import GoogleChatActionInput from '../google-chat-action-input.vue'

const REF = '$.ReferenceValueRest.{{node-1.requester.email}}'

const CASES = [
  { name: 'teams notifyEmails', C: TeamActionInput, field: 'notifyEmails' },
  { name: 'teams groupIds', C: TeamActionInput, field: 'groupIds' },
  { name: 'whatsapp notifyNumbers', C: WhatsAppActionInput, field: 'notifyNumbers' },
  { name: 'whatsapp groupIds', C: WhatsAppActionInput, field: 'groupIds' },
  { name: 'google-chat notifyEmails', C: GoogleChatActionInput, field: 'notifyEmails' },
  { name: 'google-chat groupIds', C: GoogleChatActionInput, field: 'groupIds' },
]

describe('app-action inputs reopen a saved reference on the Reference tab', () => {
  for (const { name, C, field } of CASES) {
    it(`${name}: array-wrapped reference, no persisted flag`, () => {
      const w = shallowMountWithPlugins(C, {
        props: { modelValue: { [field]: [REF] }, useEmail: true, useEmailContent: false },
      })
      expect(w.vm[`${field}ValueOriginType`]).toBe('reference')
    })

    it(`${name}: an ordinary saved value still reads as direct`, () => {
      const w = shallowMountWithPlugins(C, {
        props: { modelValue: { [field]: ['t@x.com'] }, useEmail: true, useEmailContent: false },
      })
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
        props: {
          modelValue: { [field]: [], [`${field}ValueOriginType`]: 'reference' },
          useEmail: true,
          useEmailContent: false,
        },
      })
      expect(w.vm[`${field}ValueOriginType`]).toBe('reference')
    })
  }
})
