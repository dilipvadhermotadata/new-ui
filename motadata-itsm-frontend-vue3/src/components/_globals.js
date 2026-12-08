// Globally register all base components for convenience, because they
// will be used very frequently. Components are registered using the
// PascalCased version of their file name.

import { defineAsyncComponent } from 'vue'
import upperFirst from 'lodash/upperFirst'
import camelCase from 'lodash/camelCase'

// Get the current app instance for component registration
let app = null

// Function to set the app instance (called from main.js)
export function setAppInstance(appInstance) {
  app = appInstance
}

// Function to register base components globally
export function registerBaseComponents() {
  if (!app) {
    return
  }

  // Use Vite's import.meta.glob to get all _base- prefixed .vue files in the components directory
  const baseComponents = import.meta.glob('./**/_base-*.vue', { eager: true })

  // For each matching file name...
  Object.entries(baseComponents).forEach(([fileName, module]) => {
    // Get the component config
    const componentConfig = module.default || module

    // Get the PascalCase version of the component name
    const componentName = upperFirst(
      camelCase(
        fileName
          // Get just the filename without path
          .split('/')
          .pop()
          // Remove "_base-" from the beginning
          .replace(/^_base-/, '')
          // Remove the file extension from the end
          .replace(/\.\w+$/, '')
      )
    )

    // Use the component's name property if available, otherwise use the generated name
    const finalComponentName = componentConfig.name || `Floto${componentName}`

    // Globally register the component
    app.component(finalComponentName, componentConfig)
  })
}

// Register rich editor component lazily — aieditor (~2MB) must not sit on the
// boot path. Loads only when <FlotoRichEditor> first renders.
export function registerRichEditor() {
  if (!app) {
    return
  }

  const loadRichEditor = () => import('../editor/rich-editor.vue')
  app.component('FlotoRichEditor', defineAsyncComponent(loadRichEditor))

  // TFS-42935 L6: warm the chunk after boot so the first Reply/Note editor is ready to take focus.
  const whenIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 2000))
  whenIdle(() => loadRichEditor().catch(() => {}))
}

// Register additional components that don't follow the _base- pattern
export function registerAdditionalComponents() {
  if (!app) {
    return
  }
}
