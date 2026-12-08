<template>
  <!-- Per-module override of the shared 8px card radius, as ticket also does. -->
  <FlotoScrollView class="sidebar-v2-panel-scroll pt-6 [--sv2-card-radius:10px]" suppress-x>
    <!-- Not DetailIconRowCard: that is an MListItem and only lays out as a row
         inside an MList; standalone it stacks the icon above the text. -->
    <MButton
      v-if="reviewCount !== undefined && !isPortal"
      variant="transparent"
      :shadow="false"
      class="!flex items-center mx-4 mb-3 min-h-16! w-[calc(100%-32px)] cursor-pointer gap-3 rounded-(--sv2-card-radius)! p-3! leading-normal! text-left!"
      @click="emit('open-reviews')"
    >
      <span
        class="flex! items-center justify-center size-10 shrink-0 rounded-(--sv2-card-radius) bg-(--primary-faded-bg) text-[length:var(--text-base)]! text-primary"
      >
        <MIcon name="lucide-message-square" size="md" />
      </span>
      <span class="block min-w-0 flex-1">
        <span
          class="flex items-center gap-2 text-[length:var(--text-body)]! font-semibold text-[color:var(--detail-text)]!"
        >
          {{ tc('review', 2) }}
          <span
            class="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[length:var(--text-caption)]! font-semibold leading-none text-[color:var(--primary-button-text)]!"
          >
            {{ reviewCount }}
          </span>
        </span>
        <span
          v-if="latestReviewLabel"
          class="mt-0.5 block truncate text-[length:var(--text-caption)]! font-medium detail-text-muted"
        >
          {{ latestReviewLabel }}
        </span>
      </span>
      <MIcon name="lucide-chevron-right" size="md" class="shrink-0 detail-text-muted" />
    </MButton>

    <!-- searchQuery stays an empty string so useKnowledgeFields' contract is
         unchanged; the reference has no field-search row. -->
    <div class="sidebar-v2-panel-cards flex flex-col gap-3 px-4 pb-8">
      <DetailCard
        v-if="!isPortal && !searchQuery"
        collapsible
        :divided="false"
        :padded="false"
        icon="lucide-activity"
        :title="tc('analytics')"
      >
        <div class="px-4 pb-4">
          <!-- Reviews take the slot the reference gives reader comments. -->
          <div class="mb-3 grid grid-cols-2 gap-2">
            <div
              v-for="tile in statTiles"
              :key="tile.key"
              class="kb-stat-tile flex min-w-0 items-center gap-2.5 rounded-(--sv2-card-radius) bg-(--grid-header-hover-bg) p-3"
            >
              <!-- Chip lifted off the tile, as the reference's shadow-sm. -->
              <span
                class="flex size-9 shrink-0 items-center justify-center rounded-(--sv2-card-radius) bg-(--page-background-color) text-[length:var(--text-body)]! text-primary shadow-(--shadow-feature-card)"
              >
                <MIcon :name="tile.icon" size="md" />
              </span>
              <span class="min-w-0">
                <span
                  class="block text-[length:var(--text-lg)]! font-bold leading-none tabular-nums text-[color:var(--detail-text)]!"
                >
                  {{ tile.count }}
                </span>
                <span
                  class="mt-1 block truncate text-[length:var(--text-caption)]! detail-text-muted"
                >
                  {{ tile.label }}
                </span>
              </span>
            </div>
          </div>

          <div class="rounded-(--sv2-card-radius) bg-(--detail-surface) px-3.5 py-3">
            <div class="flex items-center justify-between gap-3">
              <span
                class="inline-flex items-center gap-1.5 whitespace-nowrap text-[length:var(--text-sm)]! font-medium text-secondary-green"
              >
                <MIcon name="thumbs-up" size="md" class="text-[length:var(--text-caption)]" />
                <span class="text-[length:var(--text-base)]! font-bold tabular-nums">
                  {{ resource.positiveFeedback ?? 0 }}
                </span>
                {{ __t('helpful') }}
              </span>
              <span
                class="inline-flex items-center gap-1.5 whitespace-nowrap text-[length:var(--text-sm)]! font-medium text-[color:var(--secondary-red-dark)]!"
              >
                {{ __t('not_helpful') }}
                <span class="text-[length:var(--text-base)]! font-bold tabular-nums">
                  {{ resource.negativeFeedback ?? 0 }}
                </span>
                <MIcon name="thumbs-down" size="md" class="text-[length:var(--text-caption)]" />
              </span>
            </div>
            <!-- Only once someone has voted: 0/0 would read as 100%. -->
            <template v-if="feedbackTotal">
              <div
                class="kb-feedback-bar mt-2.5 flex h-2 w-full gap-px overflow-hidden rounded-full bg-(--border-color)"
                :style="{ '--helpful-share': helpfulPercent + '%' }"
              >
                <span
                  class="h-full w-[var(--helpful-share)] rounded-full bg-secondary-green"
                ></span>
                <span
                  class="h-full w-[calc(100%-var(--helpful-share))] rounded-full bg-secondary-red"
                ></span>
              </div>
              <div class="mt-1.5 text-[length:var(--text-caption)]! detail-text-muted">
                {{ helpfulPercent }}% · {{ __t('helpful') }}
              </div>
            </template>
          </div>
        </div>
      </DetailCard>

      <!-- Same rows as Key Information; the pin toggle flips both copies. -->
      <DetailCard
        v-if="pinnedFieldKeys.length"
        collapsible
        :divided="false"
        icon="lucide-pin"
        :title="t('pinned_fields')"
        :count="pinnedFieldKeys.length"
      >
        <PinnableFieldRow
          v-for="key in pinnedFieldKeys"
          :key="key"
          :label="fieldLabel(key)"
          :component="fieldComponent(key)"
          :component-props="fieldProps(key)"
          pinned
          @toggle-pin="togglePin(key)"
        />
      </DetailCard>

      <DetailCard
        collapsible
        :divided="false"
        icon="lucide-file-text"
        :title="t('key_information')"
      >
        <PinnableFieldRow
          v-for="key in unpinnedFieldKeys"
          :key="key"
          :label="fieldLabel(key)"
          :component="fieldComponent(key)"
          :component-props="fieldProps(key)"
          :pinned="isPinned(key)"
          @toggle-pin="togglePin(key)"
        />
      </DetailCard>

      <!-- read.vue renders these disabled beside the article. -->
      <DetailCard
        v-if="!searchQuery && (resource.fileAttachments || []).length"
        collapsible
        :divided="false"
        icon="lucide-paperclip"
        :title="tc('attachment', 2)"
        :count="resource.fileAttachments.length"
      >
        <FlotoAttachment :model-value="resource.fileAttachments" disabled class="flex-col" />
      </DetailCard>
    </div>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePinnedFields } from '@/composables/usePinnedFields'
import constants from '@/constants'
import { useKnowledgeFields } from '@/modules/knowledge/composables/useKnowledgeFields'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import DetailCard from '@/components/detail-card/detail-card.vue'
import timeago from '@/filters/timeago'

defineOptions({ name: 'KnowledgePanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  isPortal: { type: Boolean, default: false },
  /** Review count for the second stat tile; undefined renders a placeholder. */
  reviewCount: { type: Number, default: undefined },
  /** Newest review, for the summary card's "last by …" line. */
  latestReview: { type: Object, default: undefined },
})

const emit = defineEmits(['update:model-value', 'open-reviews'])

// `helpful` / `not_helpful` are module-scoped keys, so t() renders them raw.
const { t, tc, __t } = useI18n()
const searchQuery = ref('')

const { isPinned, togglePin } = usePinnedFields(constants.KNOWLEDGE)

const { pinnedFieldKeys, unpinnedFieldKeys, fieldLabel, fieldComponent, fieldProps } =
  useKnowledgeFields(props, { emit, searchQuery, isPinned })

const statTiles = computed(() => [
  {
    key: 'totalRead',
    icon: 'lucide-book-open',
    count: props.resource.totalRead ?? 0,
    label: t('total_read'),
  },
  {
    key: 'reviews',
    icon: 'lucide-message-square',
    count: props.reviewCount ?? '---',
    label: tc('review', 2),
  },
])

const feedbackTotal = computed(
  () => (props.resource.positiveFeedback ?? 0) + (props.resource.negativeFeedback ?? 0)
)
const helpfulPercent = computed(() =>
  feedbackTotal.value
    ? Math.round(((props.resource.positiveFeedback ?? 0) / feedbackTotal.value) * 100)
    : 0
)

const latestReviewLabel = computed(() => {
  const r = props.latestReview
  if (!r) return ''
  const who = r.createdByName || r.authorName
  const when = r.createdAt ? timeago(r.createdAt) : ''
  return [who, when].filter(Boolean).join(' · ')
})
</script>

<!-- Only what a utility can't express: a custom property and :deep overrides. -->
<style lang="less" scoped>
.sidebar-v2-panel-cards {
  // No border override on .detail-card — see detail-card.vue:147 (doubles it).

  // 15 + 22px line + 15 = 52px. Ant's borderless rule outranks a plain :deep().
  :deep(.detail-card.ant-collapse-borderless > .ant-collapse-item > .ant-collapse-header) {
    padding: 15px 16px !important;
  }
  :deep(.ant-collapse-header .detail-title),
  :deep(.ant-collapse-header [class*='title']) {
    font-size: var(--text-body);
    font-weight: 600;
    color: var(--detail-text);
  }

  // Reference rows are 40px centred; the shared row is 36px, label top-padded.
  :deep(.sidebar-v2-field-row) {
    min-height: 40px;
    align-items: center;
  }

  // One line, as the reference: the hover-only pin still reserves its width.
  :deep(.sidebar-v2-field-row-label) {
    padding-top: 0;
    white-space: nowrap;
  }
}
</style>
