<template>
  <RemoteOfficePicker v-if="remoteOfficeId" :model-value="remoteOfficeId" disabled text-only />
  <span v-else class="sidebar-v2-field-row-empty">---</span>
</template>

<script setup>
import RemoteOfficePicker from '@components/data-picker/remote-office-picker.vue'

defineOptions({ name: 'RemoteOfficeValue' })

defineProps({
  remoteOfficeId: { type: [String, Number], default: undefined },
})
</script>
