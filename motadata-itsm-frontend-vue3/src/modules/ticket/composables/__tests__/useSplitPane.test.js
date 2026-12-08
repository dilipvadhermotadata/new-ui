import { describe, it, expect, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { useSplitPane } from '../useSplitPane'

describe('useSplitPane — per-portal view persistence', () => {
  beforeEach(() => sessionStorage.clear())

  it("stores each portal's view under its own key", async () => {
    const tech = useSplitPane(1080, 'technician')
    const portal = useSplitPane(1080, 'support-portal')
    tech.panelMinimized.value = true
    portal.panelMaximized.value = true
    await nextTick()
    expect(JSON.parse(sessionStorage.getItem('detail-split-view:view:technician'))).toMatchObject({
      minimized: true,
      maximized: false,
    })
    expect(
      JSON.parse(sessionStorage.getItem('detail-split-view:view:support-portal'))
    ).toMatchObject({ minimized: false, maximized: true })
  })

  it("restores only its own portal's view", () => {
    sessionStorage.setItem(
      'detail-split-view:view:technician',
      JSON.stringify({ width: 900, maximized: false, minimized: true })
    )
    expect(useSplitPane(1080, 'technician').panelMinimized.value).toBe(true)
    expect(useSplitPane(1080, 'support-portal').panelMinimized.value).toBe(false)
  })

  it('falls back to the unscoped key without a portal', async () => {
    const pane = useSplitPane(1080)
    pane.panelMinimized.value = true
    await nextTick()
    expect(sessionStorage.getItem('detail-split-view:view')).not.toBeNull()
  })
})
