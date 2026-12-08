<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-action="read"
    :is-portal="isPortal"
    :pill-text="resource.name"
    :title-text="resource.subject"
  >
    <!-- No glyph inside the pill: the reference renders the bare id chip
         (KB-1) with the copy affordance DetailHeaderV2 already provides. -->
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #title-append>
      <!-- read.vue gates the edit pencil on canEdit && !trashed && not expired,
           and hides it from the portal entirely. -->
      <MTooltip v-if="canEdit" placement="bottom">
        <template #trigger>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            :aria-label="t('edit')"
            @click="emit('edit')"
          >
            <MIcon name="lucide-square-pen" size="md" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <slot name="title-append" />
    </template>
    <template #actions>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'KnowledgeDetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  isPortal: { type: Boolean, default: false },
})

const emit = defineEmits(['edit'])

const { t } = useI18n()

const canEdit = computed(
  () =>
    !props.isPortal &&
    props.resource.canEdit &&
    !props.resource.trashed &&
    props.resource.status !== 'expired'
)
</script>
