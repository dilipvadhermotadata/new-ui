<template>
  <slot :convert-to-image="capture" />
</template>

<script setup>
import { inject } from 'vue'
import Bus from '@utils/emitter'
import exportScrollableElement from '@utils/capture-scrollable-element'

defineOptions({
  name: 'ScrollableExport',
})

// Inject dependencies
const ScreenBlockerContext = inject('ScreenBlockerContext')

// Wait until lazy widgets forced to load by 'widgets:export' have swapped their
// skeletons for real content, so the screenshot doesn't capture loaders.
const waitForWidgetsToLoad = (container, { timeout = 20000, interval = 200, settle = 500 } = {}) =>
  new Promise((resolve) => {
    if (!container) return resolve()
    const start = performance.now()
    const check = () => {
      const stillLoading = container.querySelector('[class*="skeleton"]')
      if (!stillLoading || performance.now() - start > timeout) {
        setTimeout(resolve, settle) // let charts paint after skeletons clear
        return
      }
      setTimeout(check, interval)
    }
    check()
  })

// Methods
const capture = async (htmlElement, fileName, message, options) => {
  Bus.emit('widgets:export')

  // Hide create widget buttons during export
  document.querySelectorAll('.create-widget-btn').forEach((element) => {
    element.style.display = 'none'
  })

  // Block screen with loading message
  ScreenBlockerContext.block(message || 'Exporting...')

  try {
    await waitForWidgetsToLoad(htmlElement)
    // Perform the export
    await exportScrollableElement(htmlElement, fileName, options)
  } finally {
    // Always unblock and restore buttons, even if export fails
    ScreenBlockerContext.unblock()

    // Show create widget buttons again
    document.querySelectorAll('.create-widget-btn').forEach((element) => {
      element.style.display = 'block'
    })
  }
}
</script>
