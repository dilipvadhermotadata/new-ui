/**
 * Test type: Component
 * Covers: components/attachments/panel-attachments.vue
 *
 * The card's own behaviour (chips, upload row, remove) lives in
 * attachments-card.test.js; this panel only wraps it in the rail shell.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import PanelAttachments from '@/components/attachments/panel-attachments.vue'
import AttachmentsCard from '@/components/attachments/attachments-card.vue'

function mountPanel(props = {}) {
  return shallowMount(PanelAttachments, {
    props: {
      resource: { id: 1, fileAttachments: [] },
      updateApi: vi.fn(),
      ...props,
    },
  })
}

describe('PanelAttachments', () => {
  it('renders the shared AttachmentsCard inside the rail panel stack', () => {
    const wrapper = mountPanel()
    const card = wrapper.find('.sidebar-v2-panel-stack').findComponent(AttachmentsCard)
    expect(card.exists()).toBe(true)
  })

  it('forwards the record, disabled state and save handler to the card', () => {
    const resource = { id: 9, fileAttachments: [{ realName: 'a.png' }] }
    const updateApi = vi.fn()
    const card = mountPanel({ resource, disabled: true, updateApi }).findComponent(AttachmentsCard)
    expect(card.props('resource')).toEqual(resource)
    expect(card.props('disabled')).toBe(true)
    expect(card.props('updateApi')).toBe(updateApi)
  })

  it('is enabled by default', () => {
    expect(mountPanel().findComponent(AttachmentsCard).props('disabled')).toBe(false)
  })
})
