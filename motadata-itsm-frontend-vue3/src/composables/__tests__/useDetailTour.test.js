import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { useDetailTour } from '@composables/useDetailTour'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, params) => {
      if (key === 'detail_tour_point_search')
        return `Search — Find any field across ${params.module} details`
      if (key === 'detail_tour_point_tags')
        return 'Tags — Add or remove tags — the one row here you edit.'
      return key
    },
  }),
}))

const { markSeen, tourSeen } = vi.hoisted(() => ({
  markSeen: vi.fn(() => Promise.resolve()),
  tourSeen: { value: true },
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ isDetailTourGuideCompleted: tourSeen }),
  usePreferenceMethods: () => ({ markDetailTourGuideSeen: markSeen }),
}))

// A rail like the one every detail sidebar renders: panel buttons carry data-panel, the
// tour trigger is skipped, and the keyboard-shortcut helper sits under the panels.
function renderRail(panels, { withTrigger = true } = {}) {
  const rail = document.createElement('div')
  rail.className = 'sidebar-v2-shell-icons'
  panels.forEach(([id, label]) => {
    const b = document.createElement('button')
    b.setAttribute('aria-label', label)
    b.setAttribute('data-panel', id)
    b.innerHTML = `<svg data-icon="${id}"></svg>`
    rail.appendChild(b)
  })
  if (!withTrigger) return document.body.appendChild(rail)
  const trigger = document.createElement('div')
  trigger.className = 'sidebar-v2-shortcut-trigger'
  trigger.innerHTML =
    '<button aria-label="guide" data-tour-skip><svg></svg></button><button aria-label="Shortcuts"><svg data-icon="keyboard"></svg></button>'
  rail.appendChild(trigger)
  document.body.appendChild(rail)
}

describe('useDetailTour sidebar step', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })
  afterEach(() => {
    document.body.innerHTML = ''
  })

  async function buildSteps(tourKey) {
    let api
    let start
    mount(
      defineComponent({
        setup() {
          api = useDetailTour({ setActivePanel: vi.fn(), tourKey })
          return () => h('div')
        },
      }),
      {
        global: {
          // capture the provided replay hook so the test can start the tour on demand
          mixins: [
            {
              created() {
                start = this.$.provides.startDetailTour
              },
            },
          ],
        },
      }
    )
    start()
    await nextTick()
    await nextTick()
    return api.tourSteps.value
  }

  it('lists the prototype panels in order, taking icon and label from the rail', async () => {
    renderRail([
      ['properties', 'Request Properties'],
      ['activity', 'Activity & Resources'],
      ['ai', 'AI Suggestions'],
      ['notifications', 'Notifications'],
    ])
    const steps = await buildSteps('request')
    const sidebar = steps[1]
    expect(sidebar.element).toBe('.sidebar-v2-shell-icons')
    expect(sidebar.points.map((p) => p.label)).toEqual([
      'Request Properties',
      'Activity & Resources',
      'AI Suggestions',
    ])
    expect(sidebar.points[0].text).toBe('detail_tour_request_panel_properties')
    expect(sidebar.points[0].icon).toContain('data-icon="properties"')
  })

  it('skips a listed panel the rail does not render and describes the shortcut helper', async () => {
    renderRail([['properties', 'Task Properties']])
    const steps = await buildSteps('task')
    const labels = steps[1].points.map((p) => p.label)
    expect(labels).toEqual(['Task Properties', 'detail_tour_shortcuts_guide_label'])
    expect(steps[1].points[1].icon).toContain('data-icon="keyboard"')
  })

  it('drops the shortcuts bullet when the rail has no keyboard-shortcut button', async () => {
    renderRail([['properties', 'CVE Properties']], { withTrigger: false })
    const steps = await buildSteps('cve')
    expect(steps[1].points.map((p) => p.label)).toEqual(['CVE Properties'])
  })

  it('omits the sidebar step when there is no rail', async () => {
    const steps = await buildSteps('article')
    expect(steps.map((s) => s.element)).toEqual(['.detail-v2-left', '.sidebar-v2-shell-panel'])
  })

  it('splits "Label — text" copy into a bold label and keeps later dashes in the text', async () => {
    renderRail([['properties', 'Patch Properties']])
    const steps = await buildSteps('patch')
    const [search, tags] = steps[2].points
    expect(search).toMatchObject({
      label: 'Search',
      text: 'Find any field across detail_tour_patch_noun details',
    })
    expect(tags).toMatchObject({
      label: 'Tags',
      text: 'Add or remove tags — the one row here you edit.',
    })
  })
})

describe('useDetailTour lifecycle', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    tourSeen.value = true
    markSeen.mockClear()
  })

  function mountWith(options = {}) {
    let api
    mount(
      defineComponent({
        setup() {
          api = useDetailTour({ setActivePanel: vi.fn(), tourKey: 'request', ...options })
          return () => h('div')
        },
      })
    )
    return api
  }

  it('stays off and provides no replay hook when disabled (support portal)', async () => {
    tourSeen.value = false
    let provided = 'untouched'
    let api
    mount(
      defineComponent({
        setup() {
          api = useDetailTour({ setActivePanel: vi.fn(), tourKey: 'article', enabled: false })
          return () => h('div')
        },
      }),
      {
        global: {
          mixins: [
            {
              created() {
                provided = this.$.provides.startDetailTour
              },
            },
          ],
        },
      }
    )
    await nextTick()
    await nextTick()
    expect(api.isTourOpen.value).toBe(false)
    expect(provided).toBeUndefined()
    api.onTourFinish()
    expect(markSeen).not.toHaveBeenCalled()
  })

  it('auto-starts once on mount while the preference flag is unset', async () => {
    tourSeen.value = false
    const api = mountWith()
    await nextTick()
    await nextTick()
    expect(api.isTourOpen.value).toBe(true)
    expect(api.tourSteps.value[0].element).toBe('.detail-v2-left')
  })

  it('stays closed on mount once the flag is set', async () => {
    const api = mountWith()
    await nextTick()
    expect(api.isTourOpen.value).toBe(false)
  })

  it('shows the properties panel before spotlighting it', async () => {
    tourSeen.value = false
    const setActivePanel = vi.fn()
    mountWith({ setActivePanel })
    expect(setActivePanel).toHaveBeenCalledWith('properties')
  })

  it('persists the seen flag when the tour finishes', () => {
    const api = mountWith()
    api.onTourFinish()
    expect(markSeen).toHaveBeenCalledTimes(1)
  })
})
