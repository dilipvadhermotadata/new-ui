<template>
  <div class="flex flex-1 flex-col">
    <div v-if="activeEmoji.description" class="text-netural-lightest font-thin">
      <MTag :closable="false">
        {{ activeEmoji.description }}
      </MTag>
    </div>
    <div class="flex cursor-pointer">
      <template v-for="scale in ratingScales" :key="scale.scaleNumber">
        <div
          :class="{
            active:
              ratingType === 'star'
                ? scale.scaleNumber <= modelValue
                : scale.scaleNumber === modelValue,
          }"
          class="sigle-emoji"
          @click="handleChange(scale.scaleNumber)"
        >
          <MTooltip>
            <template #trigger>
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

defineOptions({
  name: 'RatingPicker',
})

// Props
const props = defineProps({
  modelValue: { type: Number, default: undefined },
  disabled: { type: Boolean, default: false },
  ratingScales: {
    type: Array,
    required: true,
    default() {
      return []
    },
  },
  ratingType: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Computed properties
const activeEmoji = computed(() => {
  return props.ratingScales.find((s) => s.scaleNumber === props.modelValue) || {}
})

// Methods
const handleChange = (value) => {
  if (props.disabled) {
    return
  }
  emit('update:modelValue', value)
}
</script>
<style lang="less" scoped>
.sigle-emoji {
  margin-right: 0.5rem; /* equivalent to mr-2 */
  font-size: 22px;
  opacity: 0.4;

  &.active {
    opacity: 1;
  }
}
</style>
