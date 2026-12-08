<template>
  <a @click="triggerAction">
    <slot name="trigger">
      <MTooltip>
        <template v-slot:trigger>
          <MButton shape="circle" class="mr-2" variant="neutral-lighter">
            <MIcon name="history" />
          </MButton>
        </template>
        {{ tc('asset_update') }}
      </MTooltip>
    </slot>
    <FlotoDrawer :open="showDrawer" @hide="showDrawer = false">
      <template v-slot:title>
        {{ tc('asset_update') }}
      </template>
      <ApprovalAssetUpdateData :stage-id="stageId" />
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref, watch } from 'vue'
import ApprovalAssetUpdateData from './approval-asset-update-data.vue'
import { useI18n } from '@/composables/useI18n'

// Define props
const props = defineProps({
  stageId: { type: Number, required: true },
  // Optional external control (v-model:open). When omitted the drawer still
  // opens via the built-in trigger click — existing usages are unaffected.
  open: { type: Boolean, default: false },
})

const { tc } = useI18n()

// Define emits
const emit = defineEmits(['trigger', 'update:open'])

// Reactive state — kept in sync with the optional `open` prop.
const showDrawer = ref(props.open)

watch(
  () => props.open,
  (value) => {
    showDrawer.value = value
  }
)

watch(showDrawer, (value) => {
  if (value !== props.open) {
    emit('update:open', value)
  }
})

// Methods
const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}
</script>
