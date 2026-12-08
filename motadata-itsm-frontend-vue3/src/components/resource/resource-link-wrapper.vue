<template>
  <div
    class="resource-title-container"
    :tabindex="0"
    role="button"
    @click="handleClick"
    @keydown.enter="handleClick"
    @keydown.space="handleClick"
  >
    <slot />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

defineOptions({
  name: 'ResourceLinkWrapper',
})

const props = defineProps({
  link: {
    type: [String, Object],
    required: true,
  },
  openInNewTab: {
    type: Boolean,
    default: false,
  },
})

const router = useRouter()

const hrefLink = computed(() => {
  return props.link ? router.resolve(props.link).href : ''
})

const handleClick = () => {
  if (props.link) {
    if (props.openInNewTab) {
      window.open(hrefLink.value, '_blank')
    } else {
      router.push(props.link)
    }
  }
}
</script>

<style lang="less" scoped>
.resource-title-container:has(.title-content) {
  display: flex;
  flex-direction: column;
}
</style>
