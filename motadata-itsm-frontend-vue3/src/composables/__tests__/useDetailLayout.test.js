import { describe, it, expect, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useDetailLayout } from '@composables/useDetailLayout'

// Mounted so the composable's onUnmounted listener cleanup actually runs.
function mountWith(options = {}) {
  let api
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useDetailLayout({ storageKey: 'test-detail-layout', ...options })
        return () => h('div')
      },
    })
  )
  return { wrapper, api }
}

const drag = (api, toClientX) => {
  api.startResize(new MouseEvent('mousedown', { clientX: 500 }))
  document.dispatchEvent(new MouseEvent('mousemove', { clientX: toClientX }))
}

describe('useDetailLayout', () => {
  beforeEach(() => localStorage.clear())

  it('widens the sidebar as the cursor moves left', () => {
    const { api } = mountWith()
    drag(api, 450)
    expect(api.sidebarWidth.value).toBe(494)
  })

  it('clamps to the max width instead of growing without bound', () => {
    const { api } = mountWith()
    drag(api, -2000)
    expect(api.sidebarWidth.value).toBe(600)
  })

  it('clamps to the min width instead of collapsing', () => {
    const { api } = mountWith()
    drag(api, 2000)
    expect(api.sidebarWidth.value).toBe(380)
  })

  it('persists the dragged width for the next mount', () => {
    const first = mountWith()
    drag(first.api, 450)
    document.dispatchEvent(new MouseEvent('mouseup'))
    first.wrapper.unmount()

    expect(mountWith().api.sidebarWidth.value).toBe(494)
  })

  it('opens the next record on the default panel, not the last one picked', () => {
    const first = mountWith()
    first.api.setActivePanel('fileDetails')
    expect(first.api.activePanel.value).toBe('fileDetails')
    first.wrapper.unmount()

    expect(mountWith().api.activePanel.value).toBe('properties')
  })

  it('stops tracking the cursor once the drag ends', () => {
    const { api } = mountWith()
    drag(api, 450)
    document.dispatchEvent(new MouseEvent('mouseup'))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 100 }))
    expect(api.sidebarWidth.value).toBe(494)
  })
})
