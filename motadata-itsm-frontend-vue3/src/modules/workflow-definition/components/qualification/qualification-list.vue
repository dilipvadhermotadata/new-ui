<template>
  <div class="flex flex-col">
    <BatchQualificationList
      v-if="qualType === 'batchQual'"
      ref="batchQualificationList"
      qual-type="batchQual"
      v-bind="$attrs"
      :model-value="modelValue"
      @update:model-value="emit('update:modelValue', $event)"
    >
      <template v-for="(_, name) in $slots" v-slot:[name]="slotData">
        <slot :name="name" v-bind="slotData" />
      </template>
    </BatchQualificationList>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import BatchQualificationList from './batch-qual-list.vue'

defineOptions({ name: 'QualificationList' })

defineProps({
  modelValue: { type: [Array, Object], required: true },
  qualType: { type: String, default: 'batchQual' },
})

const emit = defineEmits(['update:modelValue'])

const batchQualificationList = ref(null)

function collectQualifications() {
  return batchQualificationList.value?.collectQualifications()
}

defineExpose({ collectQualifications })
</script>
