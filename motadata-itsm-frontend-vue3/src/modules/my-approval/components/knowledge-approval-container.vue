<template>
  <FlotoDrawer :open="showDrawer" @hide="hideDrawer">
    <template v-slot:title> {{ displayTitle }} </template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData">
        <MButton variant="default" class="ml-2" @click="showDrawer = true">
          <MIcon name="my-approval" size="lg" class="mx-1" />
          {{ t('approval_details') }}
        </MButton>
      </slot>
    </template>
    <ApprovalContainer :module-name="constants.KNOWLEDGE" :resource-id="resourceId" disabled />
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ApprovalContainer from '@components/approval/approval-container.vue'
import Constants from '@constants'

defineOptions({ name: 'KnowledgeApprovalContainer' })

const { t } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
  title: {
    type: String,
    default: undefined, // Will use computed default
  },
})
const constants = Constants

// Create computed title with fallback
const title = computed(() => {
  return props.title || t('approval_details')
})

const showDrawer = ref(false)

// Computed title with fallback to localized default
const displayTitle = computed(() => {
  return props.title || t('approval_details')
})

function hideDrawer() {
  showDrawer.value = false
}
</script>
