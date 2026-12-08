<template>
  <slot />
</template>

<script setup>
import { provide } from 'vue'
import {
  osArchitectureOptions,
  pcSystemTypeOptions,
  booleanOptions,
  deviceStatusOptions,
  driveTypeOptions,
  pointingTypeOptions,
  connectionStatusOptions,
  activationStatusOptions,
  userAccountTypeOptions,
  memoryTypeOptions,
  mobileDeviceTypeOptions,
  usbComponentStatusOptions,
} from '../../helpers/option-map'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/modules/asset/components/propery-component-list/property-component-provider.vue
// Changes: Converted to Composition API with provide/inject pattern
// Verified: All option functions work correctly

defineOptions({
  name: 'PropertyComponentProvider',
})

// Create the property component context with all options
const propertyComponentContext = {
  name: 'propertyComponentContext',
  // add osArchitecture
  get osArchitectureOptions() {
    return osArchitectureOptions()
  },
  // add pcSystemTypeOptions
  get pcSystemTypeOptions() {
    return pcSystemTypeOptions()
  },
  // add deviceStatusOptions
  get deviceStatusOptions() {
    return deviceStatusOptions()
  },
  // add driveTypeOptions
  get driveTypeOptions() {
    return driveTypeOptions()
  },
  // add pointingTypeOptions
  get pointingTypeOptions() {
    return pointingTypeOptions()
  },
  // add connectionStatusOptions
  get connectionStatusOptions() {
    return connectionStatusOptions()
  },
  // add activationStatusOptions
  get activationStatusOptions() {
    return activationStatusOptions()
  },
  // add userAccountTypeOptions
  get userAccountTypeOptions() {
    return userAccountTypeOptions()
  },
  // add memoryTypeOptions
  get memoryTypeOptions() {
    return memoryTypeOptions()
  },
  // add boolean options
  get booleanOptions() {
    return booleanOptions()
  },
  // add mobileDeviceTypeOptions
  get mobileDeviceTypeOptions() {
    return mobileDeviceTypeOptions()
  },
  // add usbComponentStatusOptions
  get usbComponentStatusOptions() {
    return usbComponentStatusOptions()
  },
}

// Provide the context to child components
provide('propertyComponentContext', propertyComponentContext)
</script>
