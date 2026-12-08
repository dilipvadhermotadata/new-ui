<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { OriginOptions } from './origin-options.js'

defineOptions({ name: 'OriginPicker' })

const { __tc } = useI18n()

const props = defineProps({
  moduleName: {
    type: String,
    default: undefined,
  },
})

const ASSET_NON_IT = constants.ASSET_NON_IT

const unassignedValue = ref(null)

const options = computed(() => {
  const allOptions = DeepClone(OriginOptions())
  if (props.moduleName === ASSET_NON_IT) {
    return allOptions.filter((o) => !['discovery', 'agent', 'poller', 'sccm'].includes(o.key))
  }
  return allOptions
})
</script>
