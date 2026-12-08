<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="asset-management"
    route-action="baseline-view"
    :pill-text="resource.name"
    :title-text="resource.displayName"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <!-- A published baseline is frozen, so edit goes away as it did on the legacy header. -->
      <MTooltip v-if="resource.status !== 'published'" placement="bottom">
        <template #trigger>
          <FlotoLink
            :to="editRoute"
            as-button
            variant="neutral-lighter"
            shape="circle"
            :aria-label="t('edit')"
          >
            <MIcon name="lucide-square-pen" size="md" />
          </FlotoLink>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'BaselineDetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const { t } = useI18n()
const modulesStore = useModulesStore()

const editRoute = computed(() =>
  modulesStore.getModuleRoute('asset-management', 'baseline-edit', {
    params: { id: props.resource.id },
  })
)
</script>
