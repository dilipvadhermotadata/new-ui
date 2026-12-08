<template>
  <MCard class="overview-card">
    <template #header>
      <div class="flex items-center gap-2">
        <IconTile icon="layers" icon-size="sm" tone="info" :radius="4" />
        <span class="ob-card-title font-normal">{{ tc('affected_products') }}</span>
      </div>
    </template>
    <template #extra v-if="extraCount">
      <FlotoAnchorLink
        :aria-label="tc('affected_products')"
        @click="emit('navigate', 'panel:affectedProducts')"
      >
        <small>{{ t('plus_n_more', { count: extraCount }) }}</small>
        <MIcon name="chevron-right" size="md" />
      </FlotoAnchorLink>
    </template>
    <PatchPanelAffectedProducts
      ref="panelRef"
      :resource="resource"
      :limit="PREVIEW_COUNT"
      compact
    />
  </MCard>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PatchPanelAffectedProducts from '../detail/sidebar-v2/panel-affected-products.vue'
import IconTile from '@/components/icon-tile.vue'

defineOptions({ name: 'PatchOverviewAffectedProductsCard' })

// Shows the same fixed count the asset overview's Users card does; the rest
// are one click away via the sidebar panel.
const PREVIEW_COUNT = 2

defineProps({
  resource: { type: Object, required: true },
})

const emit = defineEmits(['navigate'])

const { t, tc } = useI18n()

const panelRef = ref(null)
const extraCount = computed(() => panelRef.value?.extraCount || 0)
</script>
