<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed } from 'vue'
const { tc } = useI18n()

defineOptions({ name: 'ContractStatusPicker' })

const unassignedValue = ref(null)

const options = computed(() => [
  { id: 'not_started', key: 'not_started', text: tc('not_started') },
  { id: 'active', key: 'active', text: tc('active') },
  { id: 'expired', key: 'expired', text: tc('expired') },
  { id: 'cancelled', key: 'cancelled', text: tc('cancelled') },
])
</script>
