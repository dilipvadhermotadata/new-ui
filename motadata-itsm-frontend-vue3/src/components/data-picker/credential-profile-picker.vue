<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :searchable="searchable"
    :options="options"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted, getCurrentInstance } from 'vue'
import { getCredentialProfileApi } from '@/modules/asset-management/api/discovery-agents-api'
import omit from 'lodash/omit'
import constants from '@/constants'

defineOptions({
  name: 'CredentialProfilePicker',
})

// Props
const props = defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
  allowOnlyEnabledOption: {
    type: Boolean,
    default: false,
  },
  credentialProfileType: {
    type: String,
    default: 'agent',
  },
})

// Emits
const emit = defineEmits(['change', 'update:modelValue'])

// State
const instance = getCurrentInstance()
const loadedCredentialProfile = ref([])

// Computed
const options = computed(() => {
  if (props.allowOnlyEnabledOption) {
    return loadedCredentialProfile.value
  }

  return loadedCredentialProfile.value.map((item) => omit(item, 'disabled'))
})

const credentialProfileTypeForAPi = computed(() => {
  // const constants = instance.appContext.config.globalProperties.$constants

  if (props.credentialProfileType === constants.INTEGRATION_CONNECTOR) {
    return constants.INTEGRATION_CONNECTOR
  }
  if (props.credentialProfileType === constants.FILE_SERVER) {
    return constants.FILE_SERVER
  }
  return constants.AGENT
})

// Lifecycle
onMounted(async () => {
  try {
    const { items } = await getCredentialProfileApi({}, credentialProfileTypeForAPi.value)
    loadedCredentialProfile.value = items.map((t) => ({
      ...t,
      text: t.text || t.name,
      key: t.id,
    }))
  } catch (error) {
    console.error('Error loading credential profiles:', error)
  }
})
</script>
