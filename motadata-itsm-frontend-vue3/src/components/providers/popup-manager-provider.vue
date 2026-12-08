<template>
  <slot />
</template>

<script setup>
import { ref, provide, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { findFirstFocusableElement } from '@src/utils/focus'
import { keyEvents } from '@utils/keyevents'

// Define component name
defineOptions({
  name: 'PopupManagerProvider',
})

// Get route for watching route changes
const route = useRoute()

// Reactive data
const popupManagerData = ref([])
const additionalMethods = ref([])

// Create popup context object
const popupContext = {
  get popupManagerData() {
    return popupManagerData.value
  },
  get additionalMethods() {
    return additionalMethods.value
  },
}

// Provide popup context to child components
provide('popupContext', popupContext)

// Methods
const callAdditionalFunctions = (functionKey) => {
  const fn = findFunctionKey(functionKey)
  if (fn) {
    const functionToCall = Object.values(fn)[0]
    if (typeof functionToCall === 'function') {
      functionToCall() // Call the function if it exists and is a function
    }
  }
}

const findFunctionKey = (functionKey) => {
  const item = additionalMethods.value.find((item) => Object.hasOwn(item, functionKey))
  return item || null
}

const handleKeyDown = (event) => {
  // Check if the key pressed is "Escape"
  if (event.key === keyEvents.ESCAPE) {
    event.preventDefault()
    event.stopPropagation()
    // Loop through popupmanagerdata to find the key dynamically
    const lastPickerIndex = popupManagerData.value.length - 1

    if (lastPickerIndex !== -1) {
      const handleClosePicker = Object.values(popupManagerData.value[lastPickerIndex])[0]

      if (handleClosePicker) {
        // Call the function to hide the dropdown
        if (
          Object.keys(popupManagerData.value[lastPickerIndex])[0].startsWith('popover-') &&
          !handleClosePicker.isNotPicker
        ) {
          callAdditionalFunctions('destroySearchPopover')
        }
        handleClosePicker()
      }
    }
  }
}

// Watchers
watch(
  () => route.fullPath,
  () => {
    popupManagerData.value = []
    additionalMethods.value = []
  },
  { immediate: true }
)

watch(
  popupManagerData,
  (newValue) => {
    if (
      Array.isArray(newValue) &&
      newValue.length > 0 &&
      newValue[newValue.length - 1] &&
      typeof newValue[newValue.length - 1] === 'object'
    ) {
      const lastItem = newValue[newValue.length - 1]
      const key = Object.keys(lastItem)[0]

      if (key && key.startsWith('popover-')) {
        const focusableData = findFirstFocusableElement(lastItem[key]?.refData)

        if (focusableData) {
          if (Array.isArray(focusableData)) {
            focusableData[0].focus()
          } else {
            focusableData.focus()
          }
        }
      }
    }
  },
  { deep: true }
)

// Lifecycle hooks
onMounted(() => {
  /**
   * This event listener is used to listen for the escape key being pressed.
   * When the escape key is pressed, it calls the handleKeyDown method.
   */
  document.addEventListener('keydown', handleKeyDown)
})

onBeforeUnmount(() => {
  /**
   * This method is used to remove the event listener when the component is destroyed.
   */
  document.removeEventListener('keydown', handleKeyDown)
})
</script>
