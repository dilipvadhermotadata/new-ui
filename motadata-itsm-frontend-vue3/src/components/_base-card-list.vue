<template>
  <FlotoContentLoader :loading="loading" skeleton="card-list">
    <div
      v-if="$slots.header || $slots.actions"
      class="!flex items-center justify-between px-1 pt-1 !pb-3"
    >
      <div class="text-body detail-text-secondary"><slot name="header" /></div>
      <div v-if="$slots.actions" class="shrink-0"><slot name="actions" /></div>
    </div>

    <MList v-if="items.length" :data="items" :split="false">
      <template #item="{ item }">
        <slot name="item" :item="item">
          <ResourceRowCard
            class="!mb-2 last:mb-0"
            :icon="item.icon"
            :icon-tone="item.iconTone"
            :title="item.title"
            :subtitle="item.subtitle"
            :title-wrap="titleWrap"
            :no-border="noBorder"
          >
            <template v-if="$slots['item-actions']" #actions>
              <slot name="item-actions" :item="item" />
            </template>
          </ResourceRowCard>
        </slot>
      </template>
    </MList>

    <slot v-else name="empty">
      <DetailEmptyState :icon="emptyIcon" :title="emptyTitle" :subtitle="emptySubtitle" />
    </slot>
  </FlotoContentLoader>
</template>

<script setup>
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import ResourceRowCard from '@/components/detail-card/resource-row-card.vue'

defineOptions({ name: 'FlotoCardList' })

defineProps({
  items: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  /** File names wrap instead of truncating — passed through to ResourceRowCard. */
  titleWrap: { type: Boolean, default: false },
  /** Drops each row's card border/background — passed through to ResourceRowCard. */
  noBorder: { type: Boolean, default: false },
  emptyIcon: { type: String, default: 'info-circle' },
  emptyTitle: { type: String, required: true },
  emptySubtitle: { type: String, default: undefined },
})
</script>
