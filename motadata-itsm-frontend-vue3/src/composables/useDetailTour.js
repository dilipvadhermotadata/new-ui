import { nextTick, onMounted, provide, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { detailTourPoints, detailTourPanels, detailTourPointIcons } from '@/data/detail-tour'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'

const icon = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">${paths}</svg>`
const ICON_SEARCH = icon('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>')
const ICON_FILTER = icon('<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>')
const ICON_PIN = icon('<path d="M12 17v5M9 10.8V4h6v6.8l3 3.2v3H6v-3z"/>')
const POINT_ICONS = {
  search: ICON_SEARCH,
  filter: ICON_FILTER,
  pin: ICON_PIN,
  tags: icon(
    '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1"/>'
  ),
  customize: icon(
    '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'
  ),
  clock: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  retry: icon(
    '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>'
  ),
  link: icon(
    '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>'
  ),
  edit: icon('<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>'),
  info: icon('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>'),
}

// Copy keys embed the bullet label as "Label — text"; the card bolds the label.
function splitPoint(str) {
  const at = str.indexOf(' — ')
  return at === -1 ? { text: str } : { label: str.slice(0, at), text: str.slice(at + 3) }
}

/**
 * Auto-shows once across all modules (one preference flag); action menus replay it via inject('startDetailTour').
 * `enabled: false` (support portal) neither auto-starts nor provides the replay hook, so the rail trigger hides.
 */
export function useDetailTour({ setActivePanel, tourKey, enabled = true } = {}) {
  const { t } = useI18n()
  const { isDetailTourGuideCompleted } = usePreferenceComputed()
  const { markDetailTourGuideSeen } = usePreferenceMethods()

  const isTourOpen = ref(false)
  const tourSteps = ref([])
  if (!enabled) return { isTourOpen, tourSteps, onTourFinish: () => {} }

  // Steps are read off the rendered layout because each module's rail lists different panels.
  // ponytail: first match in the document; scope to a root ref if two shells ever co-render.
  function buildSteps() {
    // Tours without per-module copy fall back to the shared (request-worded) keys.
    const pointIds = detailTourPoints[tourKey]
    const tk = (part, fallback) => (pointIds ? t(`detail_tour_${tourKey}_${part}`) : t(fallback))
    const steps = [
      {
        element: '.detail-v2-left',
        side: 'right',
        compact: true,
        title: t('detail_tour_workspace_title'),
        body: tk('workspace_body', 'detail_tour_workspace_body'),
      },
    ]
    const rail = document.querySelector('.sidebar-v2-shell-icons')
    if (rail) {
      // Icons and labels come from the rendered rail so they always match what the module shows;
      // only the descriptions are tour copy.
      const panelIds = detailTourPanels[tourKey] || []
      const points = panelIds.flatMap((id) => {
        if (id === 'shortcuts') {
          // The copy describes the keyboard cheat sheet, so only rails that mount it get the bullet.
          const svg = rail.querySelector(
            '.sidebar-v2-shortcut-trigger button:not([data-tour-skip]) svg'
          )
          if (!svg) return []
          return {
            label: t('detail_tour_shortcuts_guide_label'),
            text: t('detail_tour_shortcuts_guide_text'),
            icon: svg.outerHTML,
          }
        }
        const button = rail.querySelector(`[data-panel="${id}"]`)
        if (!button) return []
        return {
          label: button.getAttribute('aria-label'),
          text: t(`detail_tour_${tourKey}_panel_${id}`),
          icon: button.querySelector('svg')?.outerHTML || '',
        }
      })
      if (!points.length) {
        // Tours without per-module copy list whatever the rail renders.
        rail.querySelectorAll('button[aria-label]:not([data-tour-skip])').forEach((b) =>
          points.push({
            text: b.getAttribute('aria-label'),
            icon: b.querySelector('svg')?.outerHTML || '',
          })
        )
      }
      if (points.length) {
        steps.push({
          element: '.sidebar-v2-shell-icons',
          side: 'left',
          title: t('detail_tour_sidebar_title'),
          body: tk('sidebar_body', 'detail_tour_sidebar_body'),
          points,
        })
      }
    }
    steps.push({
      element: '.sidebar-v2-shell-panel',
      side: 'left',
      title: tk('properties_title', 'detail_tour_properties_title'),
      body: tk('properties_body', 'detail_tour_properties_body'),
      points: pointIds
        ? pointIds.map((id) => ({
            ...splitPoint(
              t(
                `detail_tour_point_${id}`,
                id === 'search' ? { module: t(`detail_tour_${tourKey}_noun`) } : undefined
              )
            ),
            icon: POINT_ICONS[detailTourPointIcons[id]],
          }))
        : [
            { ...splitPoint(t('detail_tour_properties_point_search')), icon: ICON_SEARCH },
            { ...splitPoint(t('detail_tour_properties_point_filter')), icon: ICON_FILTER },
            { ...splitPoint(t('detail_tour_properties_point_pin')), icon: ICON_PIN },
          ],
    })
    return steps
  }

  function startTour() {
    // The properties step spotlights that panel, so make sure it is the one showing.
    setActivePanel?.('properties')
    nextTick(() => {
      tourSteps.value = buildSteps()
      isTourOpen.value = true
    })
  }

  function onTourFinish() {
    // Failures are swallowed: at worst the tour shows again on the next detail page.
    Promise.resolve(markDetailTourGuideSeen()).catch(() => {})
  }

  provide('startDetailTour', startTour)

  onMounted(() => {
    if (!isDetailTourGuideCompleted.value) startTour()
  })

  return { isTourOpen, tourSteps, onTourFinish }
}
