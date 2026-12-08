<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    :pill-text="resource.name"
    :title-text="resource.displayName"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <ExpiryReminderBtn :resource="resource" :update-api="updateApi" />
      <MTooltip v-if="!disabled" placement="bottom">
        <template #trigger>
          <MButton
            variant="neutral-lighter"
            :shadow="false"
            shape="circle"
            :aria-label="t('edit')"
            @click="emit('edit')"
          >
            <MIcon name="lucide-square-pen" size="md" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <!-- Same split button asset and purchase carry; the Relations tab's own
           add control stays for users already on that tab. -->
      <AddRelationAction
        :module-name="moduleName"
        :resource-id="resource.id"
        :disabled="disabled"
        @added="emit('relation-added', $event)"
      />
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'
import AddRelationAction from '@/components/relation/add-relation-action.vue'
import ExpiryReminderBtn from '../expiry-reminder-btn.vue'

defineOptions({ name: 'ContractDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['relation-added', 'edit'])

const { t } = useI18n()
</script>
