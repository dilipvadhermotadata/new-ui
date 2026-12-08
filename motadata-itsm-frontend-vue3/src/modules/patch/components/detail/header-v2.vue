<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    :route-name="sourceView === 'vulnerability' ? 'vulnerability-patch-view' : moduleName"
    :pill-text="resource.name"
    :title-text="resource.title"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #actions>
      <MTooltip v-if="resource.status !== 'published'" placement="bottom">
        <template #trigger>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            :aria-label="t('edit')"
            @click="emit('edit')"
          >
            <MIcon name="pencil" size="md" />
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

defineOptions({ name: 'PatchDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  sourceView: { type: String, default: 'patch' },
})

const emit = defineEmits(['edit'])

const { t } = useI18n()
</script>
