<template>
  <FlotoDropdownPicker v-bind="$attrs" :options="options" :unassigned-value="unassignedValue" />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { architectureOptions } from '@/modules/computer/helpers/options-map'

defineOptions({ name: 'ArchitecturePicker' })

const props = defineProps({
  hiddenOptions: {
    type: Array,
    default: undefined,
  },
})

const unassignedValue = ref(null)

const options = computed(() => {
  const allOptions = architectureOptions()
  if (props.hiddenOptions?.length) {
    return DeepClone(allOptions.filter((o) => !props.hiddenOptions.includes(o.key)))
  }
  return DeepClone(allOptions)
})
</script>
