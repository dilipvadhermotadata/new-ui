<template>
  <FlotoAnchorLink :aria-label="tc('relation')" @click="triggerAction">
    <slot name="trigger">
      <MTooltip>
        <template #trigger>
          <MIcon name="link" class="mx-1" />
        </template>
        {{ tc('relation') }}
      </MTooltip>
    </slot>
    <FlotoDrawer :open="showDrawer" @hide="showDrawer = false">
      <template #title>
        <slot name="title">
          {{ tc('relation', 2) }}
        </slot>
      </template>
      <SlaRelationSelection :resource-id="resourceId" />
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SlaRelationSelection from './sla-relation-selection.vue'

defineOptions({ name: 'SLARelationDrwawer' })

const { tc } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
})

const emit = defineEmits(['trigger'])

const showDrawer = ref(false)

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}
</script>
