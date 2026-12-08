<template>
  <div :class="$attrs.class">
    <slot />
  </div>
</template>

<script setup>
import { ref, provide, watch, onMounted, onBeforeUnmount, inject } from 'vue'
import { useRoute } from 'vue-router'
import { useBrandingComposable } from '@/composables/useBranding'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { getColorFadeValue, getContrastColor, getContrastRatio } from '@utils/color'
import {
  transformColorPaletteForServer,
  transformColorPaletteForClient,
  defaultColorPalette,
} from '@modules/organization/views/theme/utils'

defineOptions({
  name: 'FlotoThemeComponent',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  portal: {
    type: String,
    required: true,
  },
})

// Composables
const route = useRoute()
const { branding } = useBrandingComposable()
const preferenceStore = usePreferenceStore()

// Reactive data
const styleTag = ref(null)
const isPreviewMode = ref(false)
const previewData = ref(null)
// Precompute default palette in server shape to avoid leaking objects into CSS
const defaultServerPalette = transformColorPaletteForServer(
  transformColorPaletteForClient(defaultColorPalette)
)
// WCAG 1.4.1 (Use of Color): a link shown inside body text must be
// distinguishable from the surrounding text when color is the only cue. We
// require >= 1.5:1 contrast between the brand primary and the body text before
// using it as the link color — a threshold validated to work across all defined
// theme palettes. Below this, a brand primary is too close to body text, so
// links stay on the default blue from variable.less.
const LINK_TEXT_MIN_CONTRAST = 1.5

// Methods
const addStyleTag = () => {
  let head = document.head || document.getElementsByTagName('head')[0]
  const existingStyleElement = document.getElementById('custom-theme-style-tag')
  const styleElement = existingStyleElement || document.createElement('style')
  styleElement.type = 'text/css'
  styleElement.id = 'custom-theme-style-tag'
  styleTag.value = styleElement
  // Ensure it is the last node so it wins the cascade
  if (styleElement.parentNode !== head) {
    head.appendChild(styleElement)
  } else {
    head.removeChild(styleElement)
    head.appendChild(styleElement)
  }
}

// For mac safari compact tab color
const updateMetaContent = (color) => {
  const existingMetaTag = document.querySelectorAll('meta[name="theme-color"]')
  if (existingMetaTag) {
    if (existingMetaTag.length) {
      existingMetaTag.forEach((node) => {
        node.content = color
      })
    }
  }
}

const ensureStyleTagAtEnd = () => {
  const head = document.head || document.getElementsByTagName('head')[0]
  const el = styleTag.value
  if (!el) return
  if (el.parentNode === head) {
    head.removeChild(el)
    head.appendChild(el)
  }
}

const updateThemeStyle = (data) => {
  if (!styleTag.value) {
    addStyleTag()
  }
  // If no data provided, fallback to default portal palette (server shape)
  if (!data) {
    data = defaultServerPalette
  }

  const styleContent = {}
  Object.keys(data).forEach((palette) => {
    Object.keys(data[palette]).forEach((theme) => {
      if (theme === 'light_theme') {
        const variablesRaw = data[palette][theme]
        const colorVariables = Object.keys(variablesRaw).reduce((acc, key) => {
          const value = variablesRaw[key]
          acc[key] =
            typeof value === 'object' && value !== null && 'color' in value ? value.color : value
          return acc
        }, {})
        const primaryColor = colorVariables['--primary']
        const primaryAltColor = colorVariables['--primary-alt']
        colorVariables['--primary-button-hover-bg'] = getColorFadeValue(primaryColor, 0.7)
        colorVariables['--outline-button-hover-bg'] = getColorFadeValue(primaryColor, 0.2)
        // Legible text for content placed on a --primary background, adapts per palette.
        const lightContrastText = getContrastColor(primaryColor)
        colorVariables['--primary-contrast-text'] = lightContrastText
        // Primary buttons must follow the customized brand color (and stay legible),
        // so override the static defaults from variable.less with the live --primary.
        colorVariables['--primary-button-bg'] = primaryColor
        colorVariables['--primary-button-text'] = lightContrastText
        colorVariables['--primary-button-hover-text'] = lightContrastText
        // Nav active/hover items sit on a --primary-alt background, so their text
        // (--nav-hover-text-color) must contrast against --primary-alt, not --primary.
        const lightAltContrastText = getContrastColor(primaryAltColor)
        colorVariables['--primary-alt-contrast-text'] = lightAltContrastText
        colorVariables['--nav-hover-text-color'] = lightAltContrastText
        // Anchors follow --primary only when it is visually distinguishable from
        // body text. Comparing against the default primary (exact equality) was
        // brittle: a near-black brand primary like #07101a differs from the
        // default #07101f yet still resembles body text (#1d2a3e), so links
        // became invisible. Instead, measure the link/body-text contrast and keep
        // the default blue when it falls below the LINK_TEXT_MIN_CONTRAST threshold.
        const lightPageTextColor = colorVariables['--page-text-color']
        if (getContrastRatio(primaryColor, lightPageTextColor) >= LINK_TEXT_MIN_CONTRAST) {
          colorVariables['--page-link-color'] = primaryColor
        }
        styleContent[':root'] = colorVariables
        updateMetaContent(primaryAltColor)
      } else if (theme === 'dark_theme') {
        const variablesRaw = data[palette][theme]
        const colorVariables = Object.keys(variablesRaw).reduce((acc, key) => {
          const value = variablesRaw[key]
          acc[key] =
            typeof value === 'object' && value !== null && 'color' in value ? value.color : value
          return acc
        }, {})
        const primaryColor = colorVariables['--primary']
        const primaryAltColor = colorVariables['--primary-alt']
        colorVariables['--primary-button-hover-bg'] = getColorFadeValue(primaryColor, 0.7)
        colorVariables['--default-tag-bg'] = getColorFadeValue(primaryColor, 0.2)
        colorVariables['--outline-button-hover-bg'] = getColorFadeValue(primaryAltColor, 0.2)
        // Legible text for content placed on a --primary background, adapts per palette.
        const darkContrastText = getContrastColor(primaryColor)
        colorVariables['--primary-contrast-text'] = darkContrastText
        // Primary buttons must follow the customized brand color (and stay legible),
        // so override the static defaults from variable.less with the live --primary.
        colorVariables['--primary-button-bg'] = primaryColor
        colorVariables['--primary-button-text'] = darkContrastText
        colorVariables['--primary-button-hover-text'] = darkContrastText
        // Nav active/hover items sit on a --primary-alt background, so their text
        // (--nav-hover-text-color) must contrast against --primary-alt, not --primary.
        const darkAltContrastText = getContrastColor(primaryAltColor)
        colorVariables['--primary-alt-contrast-text'] = darkAltContrastText
        colorVariables['--nav-hover-text-color'] = darkAltContrastText
        // Anchors follow --primary only when it is visually distinguishable from
        // body text (same rationale as the light theme above): exact equality vs
        // the default primary let near-text brand colors blend into body text.
        // Keep the default blue when link/body-text contrast is below
        // LINK_TEXT_MIN_CONTRAST.
        const darkPageTextColor = colorVariables['--page-text-color']
        if (getContrastRatio(primaryColor, darkPageTextColor) >= LINK_TEXT_MIN_CONTRAST) {
          colorVariables['--page-link-color'] = primaryColor
        }
        styleContent[`[data-theme='dark-theme']`] = colorVariables
        updateMetaContent(primaryAltColor)
      }
    })
  })

  ensureStyleTagAtEnd()
  const styleElement = styleTag.value
  if (styleElement) {
    const styleSheet = Object.keys(styleContent).reduce((str, key) => {
      str += `${key} {`
      str += Object.keys(styleContent[key]).reduce((st, variableName) => {
        st += `${variableName}: ${styleContent[key][variableName]};`
        return st
      }, '')
      str += '}'
      return str
    }, '')
    styleElement.innerText = styleSheet
  }
}

// Create theme component context AFTER function definition
const themeComponentContext = {
  name: 'themeComponentData',
  updateThemeStyle,
}

// Provide theme component context to child components
provide('themeComponentContext', themeComponentContext)

// Helpers
const applyBrandingPalette = () => {
  // In preview mode, re-apply preview data instead of branding palette
  if (isPreviewMode.value && previewData.value) {
    updateThemeStyle(previewData.value)
    return
  }

  // // Rebrand migration: force new-brand defaults until org clears saved themeColorPalette.
  // // Restore the saved-palette merge below once DB palettes are migrated.
  // updateThemeStyle(defaultServerPalette)
  const palette = branding.value?.themeColorPalette
  let formattedValue
  if (palette && palette[props.portal]) {
    formattedValue = transformColorPaletteForServer(palette[props.portal])
  } else {
    formattedValue = defaultServerPalette
  }
  updateThemeStyle(formattedValue)
}

// Watchers
watch(
  () => branding.value?.themeColorPalette,
  () => {
    applyBrandingPalette()
  },
  { immediate: true }
)

// Every global Less block ships default :root/dark vars (modifyVars in vite.config.js), and lazy
// chunks (async tabs, the idle-warmed editor) inject them without a route change — keep the theme last.
const headObserver = new MutationObserver(() => {
  const el = styleTag.value
  if (el && el.parentNode === document.head && document.head.lastElementChild !== el) {
    document.head.appendChild(el)
  }
})

// Lifecycle
onBeforeUnmount(() => headObserver.disconnect())

onMounted(() => {
  addStyleTag()
  headObserver.observe(document.head, { childList: true })
  // Handle color palette from route query
  if (route.query.colorpalette) {
    try {
      const data = JSON.parse(atob(decodeURIComponent(route.query.colorpalette)))
      isPreviewMode.value = true
      previewData.value = data
      updateThemeStyle(data)
    } catch (e) {
      // ignore
    }
  }
})
</script>
