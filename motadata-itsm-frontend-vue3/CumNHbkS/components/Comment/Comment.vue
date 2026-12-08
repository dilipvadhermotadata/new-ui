<template>
  <a-comment>
    <template #actions v-if="$slots.actions">
      <slot name="actions">
        <a @click="$attrs.reply" href="javascript:;">Reply To</a>
      </slot>
    </template>
    <template #author v-if="author || $slots.author">
      <slot name="author">{{ author }}</slot>
    </template>
    <template #avatar v-if="avatarSrc || $slots.avatar">
      <slot name="avatar">
        <m-avatar :src="avatarSrc" />
      </slot>
    </template>
    <template #datetime v-if="datetime || $slots.datetime">
      <slot name="datetime">{{ datetime }}</slot>
    </template>
    <template #content>
      <slot name="content" />
    </template>
    <slot />
  </a-comment>
</template>

<script setup>
import { Comment as AComment } from 'ant-design-vue'

defineOptions({
  name: 'MComment',
})
const props = defineProps({
  avatarSrc: {
    type: String,
  },
  author: {
    type: String,
  },
  datetime: {
    type: String,
  },
})
</script>
