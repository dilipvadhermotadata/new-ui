<script setup>
import { onMounted, ref, computed, getCurrentInstance } from 'vue'
import { getApiCredentialsApi } from '@/modules/integration/api-credential-api'

defineOptions({
  name: 'ApiCredentialsPicker',
})

const props = defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['change'])

const unassignedValue = 0
const loadedCredentials = ref([])
const selectedEventName = 'credentialsSelected'

const { attrs } = getCurrentInstance()
const value = computed(() => attrs.value)
const multiple = computed(() => attrs.multiple)

const options = computed(() => loadedCredentials.value)

onMounted(async () => {
  const { items } = await getApiCredentialsApi({})
  loadedCredentials.value = items.map((t) => ({
    ...t,
    text: t.text || t.name,
    key: t.id,
  }))

  if (value.value && !multiple.value) {
    const v = Array.isArray(value.value) ? value.value : [value.value]
    const allAvailableIds = loadedCredentials.value.map((u) => u.id)
    const missingItems = v.filter((id) => !allAvailableIds.includes(id))

    if (missingItems.length) {
      emit('change', unassignedValue)
    }
  }
})
</script>

<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :searchable="searchable"
    :options="options"
    :unassigned-value="unassignedValue"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>
