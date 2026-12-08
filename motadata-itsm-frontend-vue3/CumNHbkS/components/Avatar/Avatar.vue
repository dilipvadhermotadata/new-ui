<template>
  <a-avatar :alt="alt" :shape="shape" :size="size" v-bind="additionalProps">
    <!-- Ant renders the icon INSTEAD of children, so an unconditional slot always wins -->
    <template v-if="$slots.icon" #icon>
      <slot name="icon" />
    </template>
    <slot/>
  </a-avatar>
  
</template>

<script setup>
import { computed } from 'vue'
import { Avatar as AAvatar } from 'ant-design-vue'

defineOptions({
  name: 'MAvatar',
})

const props = defineProps({
  icon: {
    type: String
  },
  shape: {
    type: String,
    default: 'circle'
  },
  size: {
    type: [Number, String],
    default: 50
  },
  src: {
    type: String
  },
  alt: {
    type: String,
    default: 'Avatar'
  }
})

const additionalProps = computed(() => {
  const p = {}
  if (props.icon) {
    p.icon = props.icon
  }
  if (props.src) {
    p.src = props.src
  }
  return p
})
</script>
