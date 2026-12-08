<template>
  <a-select-opt-group v-bind="$attrs">
    <template #label>
      <slot name="label"/>
    </template>
    <slot/>
  </a-select-opt-group>
</template>

<script setup>
import { SelectOptGroup as ASelectOptGroup } from 'ant-design-vue'

defineOptions({ name: 'MSelectOptGroup' })

</script>
