<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref } from 'vue'
import projectStatus from '@modules/project/helpers/status'

defineOptions({ name: 'ProjectStatusPicker' })

const unassignedValue = ref(null)
const projectOptions = projectStatus()

const options = ref(projectOptions)
</script>
