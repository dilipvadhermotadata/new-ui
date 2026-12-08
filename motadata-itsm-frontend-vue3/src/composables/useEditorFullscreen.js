import { ref, onMounted, onBeforeUnmount } from 'vue'
import { exitFullScreen } from '@/utils/fullscreen'

/**
 * Expand/collapse for a compose card's header button.
 *
 * Only the rich editor goes fullscreen, not the card around it — the header
 * button drives the editor's own (hidden) toolbar fullscreen instead of
 * requesting fullscreen itself, so rich-editor's flag, layout class and toolbar
 * icon stay in sync with the browser.
 *
 * The `isFullscreen` flag is mirrored from `fullscreenchange`, never set by the
 * toggle: Esc exits without telling us, so a self-driven flag drifts to
 * "Collapse" on an already-exited editor.
 *
 * Bind `elementRef` with `ref=` on the card — the editor's button is looked up
 * inside it.
 */
export function useEditorFullscreen() {
  const isFullscreen = ref(false)
  const elementRef = ref(null)

  const editorButton = () => elementRef.value?.querySelector('.fullscreen-button')

  function toggle() {
    editorButton()?.click()
  }

  function sync() {
    const active = document.fullscreenElement
    isFullscreen.value = Boolean(active && elementRef.value?.contains(active))
  }

  /**
   * Call BEFORE unmounting the card: the fullscreen element lives inside it, so
   * tearing it down first leaves the browser fullscreen with nothing to paint.
   */
  async function exitIfActive() {
    const active = document.fullscreenElement
    if (!active || !elementRef.value?.contains(active)) return
    const button = editorButton()
    if (button) {
      button.click()
      return
    }
    try {
      await document.exitFullscreen()
    } catch {
      exitFullScreen() // vendor-prefixed fallback
    }
  }

  onMounted(() => document.addEventListener('fullscreenchange', sync))
  onBeforeUnmount(() => document.removeEventListener('fullscreenchange', sync))

  return { isFullscreen, elementRef, toggle, exitIfActive }
}
