<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" @change="emit('change', $event)" />
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { computed } from 'vue'
const { tc } = useI18n()

defineOptions({ name: 'PatchTypePicker' })

const emit = defineEmits(['change'])

const options = computed(() => [
  { text: tc('os_patch'), key: 'os_patch' },
  { text: tc('third_party'), key: 'third_party' },
])
</script>
