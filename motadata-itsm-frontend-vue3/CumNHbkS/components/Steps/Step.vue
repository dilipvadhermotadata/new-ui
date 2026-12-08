<template>
  <a-step v-bind="$attrs" :status="status">
    <template v-if="$slots.title" #title>
      <slot name="title" />
    </template>
    <template v-if="$slots.description" #description>
      <slot name="description" />
    </template>
    <template v-if="$slots.icon" #icon>
      <slot name="icon" />
    </template>
    <template v-if="$slots.subTitle" #subTitle>
      <slot name="subTitle" />
    </template>
    <slot />
  </a-step>
  
</template>

<script setup>
import { Step as AStep } from 'ant-design-vue'

defineOptions({
  name: 'MStep'
})

defineProps({
  status: {
    type: String
  }
})
</script>
