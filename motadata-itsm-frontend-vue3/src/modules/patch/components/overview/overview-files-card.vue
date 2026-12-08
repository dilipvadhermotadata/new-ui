<template>
  <MCard class="overview-card">
    <template #header>
      <div class="flex items-center gap-2">
        <IconTile icon="files" icon-size="sm" tone="neutral" :radius="4" />
        <span class="ob-card-title">{{ t('file_details') }}</span>
      </div>
    </template>
    <template #extra v-if="extraCount">
      <FlotoAnchorLink
        :aria-label="t('file_details')"
        @click="emit('navigate', 'panel:fileDetails')"
      >
        <small>{{ t('plus_n_more', { count: extraCount }) }}</small>
        <MIcon name="chevron-right" size="md" />
      </FlotoAnchorLink>
    </template>
    <PatchPanelFileDetails
      ref="panelRef"
      :resource="resource"
      :resource-id="resourceId"
      :update-api="updateApi"
      :limit="PREVIEW_COUNT"
      compact
      @refresh="emit('refresh', $event)"
    />
  </MCard>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PatchPanelFileDetails from '../detail/sidebar-v2/panel-file-details.vue'
import IconTile from '@/components/icon-tile.vue'

defineOptions({ name: 'PatchOverviewFilesCard' })

// Shows the same fixed count the asset overview's Users card does; the rest
// are one click away via the sidebar panel.
const PREVIEW_COUNT = 2

defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['navigate', 'refresh'])

const { t } = useI18n()

const panelRef = ref(null)
const extraCount = computed(() => panelRef.value?.extraCount || 0)
</script>
