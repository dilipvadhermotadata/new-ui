<template>
  <MTooltip v-if="!inApproval" placement="top">
    <template #trigger>
      <MButton
        variant="transparent"
        class="small-icon-button shrink-0 pfr-pin-hoverable"
        :class="{ 'pfr-pin-btn--active': pinned }"
        @click.stop.prevent="emit('toggle')"
      >
        <MIcon :name="pinned ? 'lucide-pin-off' : 'lucide-pin'" size="sm" />
      </MButton>
    </template>
    {{ pinned ? t('unpin_field') : t('pin_field') }}
  </MTooltip>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useIsApprovalDetailHost } from '@/composables/useApprovalDetailHost'

defineOptions({
  name: 'FieldPinButton',
})

defineProps({
  pinned: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle'])
const { t } = useI18n()
// Approvers see the record's saved pins but cannot change them.
const inApproval = useIsApprovalDetailHost()
</script>
