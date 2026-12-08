<template>
  <a-card-meta>
    <template #title v-if="$slots.header">
      <slot name="header" />
    </template>
    <template #avatar v-if="$slots.avatar || avatar">
      <slot name="avatar">
        <m-avatar :src="avatar" />
      </slot>
    </template>
    <template #description>
      <slot />
    </template>
  </a-card-meta>
</template>

<script setup>
import { CardMeta as ACardMeta } from 'ant-design-vue'

import MAvatar from '../Avatar'

defineOptions({
  name: 'MCardMeta',
})
const props = defineProps({
  avatar: {
    type: String,
  },
})
const { avatar } = props
</script>
