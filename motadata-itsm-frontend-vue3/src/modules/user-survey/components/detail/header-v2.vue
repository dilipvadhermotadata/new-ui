<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="user-survey"
    :pill-text="resource.name"
    :title-text="resource.displayName"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <!-- Status moves only through the actions (launch, cancel, close), so the
           header offers no status picker, as the legacy page did not. -->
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
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'UserSurveyDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  /** Closed or cancelled surveys (or a disabled host) can no longer be edited. */
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['edit'])

const { t } = useI18n()
</script>
