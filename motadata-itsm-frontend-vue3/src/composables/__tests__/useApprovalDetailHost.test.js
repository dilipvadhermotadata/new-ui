import { describe, it, expect } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import {
  provideApprovalDetailHost,
  useIsApprovalDetailHost,
} from '@/composables/useApprovalDetailHost'

const mountProbe = ({ withHost }) => {
  let isHost
  const Child = defineComponent({
    setup() {
      isHost = useIsApprovalDetailHost()
      return () => h('div')
    },
  })
  const Parent = defineComponent({
    setup() {
      if (withHost) {
        provideApprovalDetailHost()
      }
      return () => h('div', [h(Child)])
    },
  })
  mount(Parent)
  return isHost
}

describe('useApprovalDetailHost', () => {
  it('is false when no ancestor is the approval detail host', () => {
    expect(mountProbe({ withHost: false })).toBe(false)
  })

  it('is true in a descendant of the approval detail host', () => {
    expect(mountProbe({ withHost: true })).toBe(true)
  })
})
