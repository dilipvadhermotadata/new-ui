<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { remoteDeployStageOptions } from '@/modules/remote-deployment/helpers/options-map'

defineOptions({ name: 'DeploymentStagePicker' })

const unassignedValue = ref(null)

const options = computed(() => DeepClone(remoteDeployStageOptions()))
</script>
