<template>
  <a-list-item>
    <template #actions v-if="$slots.actions">
      <slot name="actions" />
    </template>
    <template #extra >
      <slot name="extraContent" />
    </template>
    <slot />
  </a-list-item>
</template>

<script setup>
import { List } from 'ant-design-vue';

const AListItem = List.Item;

defineOptions({
  name: 'MListItem',
});
</script>