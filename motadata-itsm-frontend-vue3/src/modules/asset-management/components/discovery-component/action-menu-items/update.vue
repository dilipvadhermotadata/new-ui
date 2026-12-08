<template>
  <FlotoAnchorLink :aria-label="tc('edit')" @click="handleClick">
    <MIcon name="pencil" class="action-menu-icon" size="lg" />
    <span class="mx-1 action-menu-text">
      {{ tc('edit') }}
    </span>
  </FlotoAnchorLink>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'UpdateAction',
})

const { tc } = useI18n()

const props = defineProps({
  updateFn: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger'])

const handleClick = () => {
  props.updateFn()
  emit('trigger')
}
</script>
