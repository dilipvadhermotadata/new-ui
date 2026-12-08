<template>
  <component
    :is="selectionComponent"
    :value="value"
    :checked="checked"
    class="flex items-center min-w-0"
    @[event]="$emit('toggle', value)"
  >
    <div class="flex items-center min-w-0">
      <FlotoDot v-if="option.color" :bg="option.color" class="mx-1" />
      <div>
        <FlotoUserAvatar
          v-if="option.avatar"
          size="small"
          :avatar="option.avatarType !== 'icon' ? option.avatar : undefined"
        />
      </div>
      <MTooltip>
        <template v-slot:trigger>
          <span class="text-ellipsis min-w-0 !ml-1">{{ label }}</span>
        </template>
        {{ label }}
      </MTooltip>
    </div>
  </component>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'DropdownValueRow',
})

const props = defineProps({
  option: { type: Object, required: true },
  checked: { type: Boolean, default: false },
  selectionComponent: { type: String, required: true },
  event: { type: String, required: true },
})

defineEmits(['toggle'])

const value = computed(() => {
  const o = props.option
  if ('key' in o) return o.key
  if ('id' in o) return o.id
  return o.value
})

const label = computed(() => props.option.text || props.option.name || props.option.label)
</script>
