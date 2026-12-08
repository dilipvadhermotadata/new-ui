<template>
  <div
    :class="shape"
    :style="{
      backgroundColor: bg,
      height: `${size}px`,
      width: `${size}px`,
      minWidth: `${size}px`,
    }"
    @click="$emit('click')"
  ></div>
</template>

<script setup>
defineOptions({
  name: 'FlotoDot',
})

defineProps({
  bg: {
    type: String,
    default: '#cecece',
  },
  size: {
    type: Number,
    default: 8,
  },
  shape: {
    type: String,
    default: 'dot',
  },
})

defineEmits(['click'])
</script>

<style scoped>
.dot {
  border-radius: 100%;
  display: inline-block;
}

.square {
  border-radius: 4px;
  display: inline-block;
}
</style>
