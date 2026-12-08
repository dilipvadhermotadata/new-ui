<template>
  <div class="flex items-center">
    <div v-if="activeEmoji.description" class="text-netural-lightest font-thin">
      <MTag :closable="false">
        {{ activeEmoji.description }}
      </MTag>
    </div>
    <div class="flex cursor-pointer">
      <template v-for="scale in systemAsCustonField.ratingScales" :key="scale.scaleNumber">
        <div
          :class="{
            active:
              ratingType === 'star'
                ? scale.scaleNumber <= currentValue
                : scale.scaleNumber === currentValue,
          }"
          class="sigle-emoji mr-2"
          @click="handleChange(scale.scaleNumber)"
        >
          <MTooltip>
            <template v-slot:trigger>
              <img
                loading="lazy"
                v-if="ratingType === 'custom'"
                :src="scale.emojiFileSrc"
                style="height: 22px"
              />
              <span v-else>{{ scale.emoji }}</span>
            </template>
            {{ scale.description }}
          </MTooltip>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useFormStore } from '@state/form/formStore'

defineOptions({
  name: 'RequestRatingView',
})

// Props
const props = defineProps({
  // Vue 3 modelValue prop (primary)
  modelValue: { type: Number, default: 0 },
  // Backward compatibility with Vue 2 value prop
  value: { type: Number, default: 0 },
  disabled: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits([
  'update:modelValue', // Vue 3 v-model event
  'change', // Backward compatibility
])

// Store
const formStore = useFormStore()

// Support both legacy value and Vue 3 modelValue
const currentValue = computed(() =>
  props.modelValue !== undefined ? props.modelValue : props.value
)

// Computed properties
const systemAsCustonField = computed(() => {
  return formStore.feedbackFields().find((f) => f.canDelete === false) || {}
})

const activeEmoji = computed(() => {
  return (
    systemAsCustonField.value.ratingScales?.find((s) => s.scaleNumber === currentValue.value) || {}
  )
})

const ratingType = computed(() => {
  return systemAsCustonField.value.ratingType
})

// Methods
const handleChange = (value) => {
  if (props.disabled) {
    return
  }
  // Emit both Vue 3 and Vue 2 events for compatibility
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
<style lang="less" scoped>
.sigle-emoji {
  // font-size: 32px;
  opacity: 0.4;

  &.active {
    opacity: 1;
  }
}
</style>
