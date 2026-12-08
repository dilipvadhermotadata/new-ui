<template>
  <!-- The list registers its page under the module name (software_license) but
       routes under software-license, so the route name is passed explicitly. -->
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="software-license"
    :pill-text="resource.name"
    :title-text="resource.displayName"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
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
      <!-- Shortcut into the Allocation tab's own drawer; that tab keeps its
           button for users already on it. -->
      <MButton v-if="!disabled && canAllocate" variant="primary" @click="emit('allocate')">
        {{ t('allocate') }}
      </MButton>
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'SoftwareLicenseDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  /** False until the tab set carries an allocation tab to open. */
  canAllocate: { type: Boolean, default: false },
})

const emit = defineEmits(['allocate', 'edit'])

const { t } = useI18n()
</script>
