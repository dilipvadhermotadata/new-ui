<template>
  <RouterLink v-if="!asButton" v-bind="filteredAttrs" @click="onLinkClick">
    <slot />
  </RouterLink>
  <MButton v-else v-bind="filteredAttrs" @click="handleClick">
    <template #icon>
      <slot name="icon" />
    </template>
    <slot />
  </MButton>
</template>

<script setup>
import { useAttrs, computed } from 'vue'
import { useRouter } from 'vue-router'

defineOptions({
  name: 'FlotoLink',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  asButton: { type: Boolean, default: false },
})

// Composables
const router = useRouter()
const attrs = useAttrs()

// Normalize/sanitize attributes for standard anchor behavior in Vue 3
const isDisabled = computed(() => attrs.disabled === true || attrs.disabled === 'true')

const filteredAttrs = computed(() => {
  const out = { ...attrs }
  // remove boolean-disabled when falsy; add aria-disabled when truthy
  if (isDisabled.value) {
    out['aria-disabled'] = true
  }
  delete out.disabled
  // security best-practice for new tabs
  if (out.target === '_blank' && !out.rel) {
    out.rel = 'noopener noreferrer'
  }
  return out
})

const onLinkClick = (e) => {
  if (isDisabled.value) {
    e.preventDefault()
    e.stopPropagation()
  }
}

const handleClick = () => {
  if (isDisabled.value) return
  router.push(attrs.to)
}
</script>
