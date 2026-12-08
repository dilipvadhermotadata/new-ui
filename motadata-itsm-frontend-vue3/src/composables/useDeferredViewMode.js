import { ref, watch } from 'vue'

/**
 * Lags the rendered view one painted frame behind `viewMode`, so a card/list
 * swap can show the target view's skeleton before its blocking render starts.
 */
export function useDeferredViewMode(viewMode) {
  const renderedMode = ref(viewMode.value)
  const switchingView = ref(false)

  watch(viewMode, (mode) => {
    if (mode === renderedMode.value) return
    switchingView.value = true
    // Two frames: the first runs before the skeleton paints, the second after.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        renderedMode.value = viewMode.value
        switchingView.value = false
      })
    )
  })

  return { renderedMode, switchingView }
}
