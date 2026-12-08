<template>
  <MIcon :name="(iconMap[moduleName] || {}).name || 'tire-rugged'" size="2x" class="mx-1" />
</template>

<script setup>
import constants from '@/constants'

defineProps({
  moduleName: { type: String, required: true },
})

const iconMap = {
  [constants.REQUEST]: {
    name: 'ticket-alt',
  },
  [constants.SERVICE_CATALOG]: {
    name: 'shopping-cart',
  },
  [constants.PROBLEM]: {
    name: 'problem',
  },
  [constants.CHANGE]: {
    name: 'change',
  },
  [constants.RELEASE]: {
    name: 'box-full',
  },
  [constants.ASSET]: {
    name: 'laptop',
  },
  [constants.KNOWLEDGE]: {
    name: 'lightbulb-on',
  },
  [constants.APPROVAL]: {
    name: 'user-check',
  },
}
</script>
