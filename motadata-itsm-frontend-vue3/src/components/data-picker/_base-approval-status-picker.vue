<template>
  <FlotoDropdownPicker
    :disabled="disabled"
    :multiple="multiple"
    :options="options"
    v-bind="attrs"
    @change="handleChange"
    v-on="listeners"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData" />
    </template>

    <!-- Uncomment and customize if needed
    <template v-slot:menu-item="{ item, selectItem }">
      <div
        class="dropdown-item flex items-center"
        @click.stop="selectItem(item)"
      >
        <ApprovalStatusIcon
          v-if="item.key !== 'null'"
          size="sm"
          :status="item.key"
          show-status
        />
        <template v-else>
          <span class="flex items-center">
            <i class="anticon text-neutral-light"></i>
            <span class="ml-1 text-neutral-light">
              {{ item.text }}
            </span>
          </span>
        </template>
      </div>
    </template>
    -->
  </FlotoDropdownPicker>
</template>

<script setup>
import { computed } from 'vue'
import { cloneDeep as DeepClone } from 'lodash-es'
import { useAttrs, defineProps, defineEmits } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { ApprovalStatusOptions } from './approval-status-options'
const { __tc } = useI18n()

const CheckerApprovalStatusOptions = () => [
  { id: 'pending', key: 'pending', text: __tc('pending') },
  { id: 'completed', key: 'completed', text: __tc('completed') },
]

const props = defineProps({
  disabled: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  excludedStatus: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['change'])
const attrs = useAttrs()

const listeners = computed(() => {
  const result = { ...attrs }
  delete result.onChange
  return result
})

const options = computed(() => {
  let currentList = DeepClone(ApprovalStatusOptions())
  if (props.excludedStatus.length) {
    currentList = currentList.filter(
      (o) => !props.excludedStatus.includes((o.key || '').toLowerCase())
    )
  }
  return currentList
})

function handleChange(value) {
  emit('change', value)
}
</script>
