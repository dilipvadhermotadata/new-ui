<template>
  <!-- Reference opens reviews in a drawer, not a rail panel; the container
       inside is the one read.vue rendered in its right column. -->
  <FlotoDrawer
    :open="open"
    width="680px"
    root-class-name="kb-reviews-drawer"
    @hide="emit('update:open', false)"
  >
    <template #title>
      <span class="kb-reviews-drawer__title">
        {{ tc('review', 2) }}
        <span v-if="count !== undefined" class="kb-reviews-drawer__count">— {{ count }}</span>
      </span>
    </template>

    <!-- V2, as ticket's new detail UI uses. A review thread has one type, so
         there is no quick-action bar to open the composer from. -->
    <ConversationContainerV2
      :key="renderKey"
      :module-name="moduleName"
      :resource="resource"
      :resource-id="resource.id"
      :can-add-review="resource.ableToAddReview"
      :apply-added-by-filter="!isPortal"
      :fetch-fn="fetchFn"
      compact
      auto-open-editor
      :rich-box-rows="3"
      :empty-title="t('no_reviews_yet')"
      :empty-subtitle="t('no_reviews_yet_subtitle')"
      class="h-full"
      @refresh="emit('refresh')"
    />
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import ConversationContainerV2 from '@components/conversation/v2/conversation-container-v2.vue'

defineOptions({ name: 'KnowledgeReviewsDrawer' })

defineProps({
  open: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  /** Built by the orchestrator so the portal sees only its own reviews. */
  fetchFn: { type: Function, required: true },
  isPortal: { type: Boolean, default: false },
  count: { type: Number, default: undefined },
  /** Bump to force a refetch after an action elsewhere on the page. */
  renderKey: { type: Number, default: 0 },
})

const emit = defineEmits(['update:open', 'refresh'])

const { t, tc } = useI18n()
</script>

<style lang="less" scoped>
.kb-reviews-drawer__title {
  font-size: var(--text-regular);
  font-weight: 600;
  line-height: 24px;
  color: var(--detail-text);
}
.kb-reviews-drawer__count {
  font-weight: 400;
  color: var(--detail-text-muted);
}
</style>

<!-- Global: Ant portals the panel to <body>, out of :deep()'s reach. -->
<style lang="less">
// 12, not drawer.less's default: ConversationContainerV2 adds its own 12px
// inset, so the two land on the 24 the header title sits at.
.kb-reviews-drawer .ant-drawer-content .ant-drawer-body {
  padding: 16px 12px !important;
}
</style>
