<template>
    <a-list-item-meta>
      <template #avatar v-if="$slots.avatar || avatarSrc">
        <slot name="avatar">
          <m-avatar :src="avatarSrc" />
        </slot>
      </template>
      <template #title v-if="$slots.title">
        <slot name="title" />
      </template>
      <template #description>
        <slot />
      </template>
    </a-list-item-meta>
  </template>
  
  <script setup>
  import { List } from 'ant-design-vue';
  
  const AListItemMeta = List.Item.Meta;
  
  defineOptions({
    name: 'MListItemMeta',
  });
  
  const props = defineProps({
    avatarSrc: {
      type: String,
    },
  });
  const { avatarSrc } = props
  </script>