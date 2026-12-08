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
      <FlotoLink
        v-if="!disabled && purchaseStatus === statusName['generated']"
        :to="modulesStore.getModuleRoute('purchase', 'edit', { params: { id: resource.id } })"
      >
        <MTooltip placement="bottom">
          <template #trigger>
            <MButton
              variant="neutral-lighter"
              :shadow="false"
              shape="circle"
              :aria-label="t('edit')"
            >
              <MIcon name="lucide-square-pen" size="md" />
            </MButton>
          </template>
          {{ t('edit') }}
        </MTooltip>
      </FlotoLink>
      <!-- Same split button asset and ticket carry; the Relations tab's own
           add control stays for users already on that tab. -->
      <AddRelationAction
        :module-name="moduleName"
        :resource-id="resource.id"
        :disabled="disabled || relationDisabled"
        @added="emit('relation-added', $event)"
      />
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'
import AddRelationAction from '@/components/relation/add-relation-action.vue'
import { getPurchaseStatusSystemName } from '../../helpers/status'

defineOptions({ name: 'PurchaseDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  purchaseStatus: { type: String, default: undefined },
  relationDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['relation-added'])

const { t } = useI18n()
const modulesStore = useModulesStore()
const statusName = getPurchaseStatusSystemName
</script>
