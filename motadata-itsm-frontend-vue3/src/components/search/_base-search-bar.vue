<template>
  <SearchBarProvider
    :module-name="moduleName"
    :prevent-api="onlyKeywords"
    :prevent-supported-api="preventSupportedApi"
    :sub-module-name="subModuleName"
    :credential-profile-type="credentialProfileType"
    :is-requester="isRequester"
  >
    <Search
      ref="searchRef"
      v-bind="$attrs"
      :module-name="moduleName"
      :only-keywords="onlyKeywords"
      :credential-profile-type="credentialProfileType"
      :is-requester="isRequester"
      :model-value="currentValue"
      @change="handleChange"
    />
  </SearchBarProvider>
</template>

<script setup>
import { ref, computed } from 'vue'
import SearchBarProvider from './search-bar-provider.vue'
import Search from './search.vue'

defineOptions({
  name: 'FlotoSearchBar',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  // Vue 3 v-model support
  modelValue: { type: [Array, Object], default: undefined },
  // Vue 2 backward compatibility
  value: { type: [Array, Object], default: undefined },
  moduleName: { type: String, required: true },
  onlyKeywords: { type: Boolean, default: false },
  preventSupportedApi: { type: Boolean, default: false },
  subModuleName: { type: String, default: undefined },
  credentialProfileType: { type: String, default: 'agent' },
  isRequester: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits([
  'update:modelValue', // Vue 3 v-model event
  'change', // Vue 2 backward compatibility
])

// Support both Vue 2 (value) and Vue 3 (modelValue) props
const currentValue = computed(() =>
  props.modelValue !== undefined ? props.modelValue : props.value
)

// Template refs
const searchRef = ref(null)

// Methods
const handleChange = (event) => {
  // Emit both Vue 2 and Vue 3 events
  emit('change', event)
  emit('update:modelValue', event)
}

const addKeyword = (k) => {
  searchRef.value?.addKeyword(k)
}

const resetSearch = (notifyParent) => {
  searchRef.value?.resetSearch(notifyParent)
}

// Expose methods
defineExpose({
  addKeyword,
  resetSearch,
})
</script>
