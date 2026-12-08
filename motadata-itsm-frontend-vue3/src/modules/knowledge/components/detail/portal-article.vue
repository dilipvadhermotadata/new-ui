<template>
  <FlotoFixedView>
    <div
      ref="scrollRef"
      class="kb-portal-scroll relative flex h-full flex-col overflow-y-auto overflow-x-hidden px-6"
    >
      <ArticleNavigator :scroller="scrollRef" />

      <div class="mx-auto w-full max-w-190 pb-16 pt-10">
        <div class="mb-9">
          <div class="mb-3">
            <span class="resource-name-pill">{{ resource.name }}</span>
          </div>

          <h1
            class="m-0 text-[length:var(--text-hero)]! leading-[1.22] font-bold tracking-[-0.015em] text-[color:var(--page-text-color)]!"
          >
            {{ resource.subject }}
          </h1>

          <FlotoUserDrawer :user-id="resource.owner" :disabled="true" class="mt-4 block min-w-0">
            <template #default="{ mainUser }">
              <span class="flex min-w-0 items-center gap-2">
                <FlotoUserAvatar size="small" :avatar="(mainUser || {}).avatar" />
                <span class="block min-w-0">
                  <span
                    class="block truncate text-[length:var(--text-body)]! font-semibold leading-tight text-[color:var(--page-text-color)]!"
                  >
                    {{ mainUser.name || mainUser.email || '---' }}
                  </span>
                  <span
                    class="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[length:var(--text-sm)]! leading-tight detail-text-muted"
                  >
                    <span
                      v-for="(entry, index) in metaEntries"
                      :key="entry.key"
                      class="inline-flex items-center gap-1.5"
                    >
                      <span v-if="index" class="text-[color:var(--detail-border)]!">·</span>
                      <MIcon
                        v-if="entry.icon"
                        :name="entry.icon"
                        class="text-[length:var(--text-caption)]"
                      />
                      {{ entry.text }}
                      <span v-if="entry.suffix" class="ml-1 detail-text-muted">
                        {{ entry.suffix }}
                      </span>
                    </span>
                  </span>
                </span>
              </span>
            </template>
          </FlotoUserDrawer>

          <div
            class="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-0 border-b border-solid border-(--detail-border) py-2.5"
          >
            <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <MTooltip v-for="stat in stats" :key="stat.key" placement="top">
                <template #trigger>
                  <component
                    :is="stat.onClick ? 'MButton' : 'span'"
                    :variant="stat.onClick ? 'transparent' : undefined"
                    :shadow="stat.onClick ? false : undefined"
                    class="btn-unstyled gap-1.5 text-[color:var(--stat-color,var(--detail-text-secondary))]!"
                    :class="stat.onClick ? 'group cursor-pointer' : 'cursor-default'"
                    :style="stat.color ? { '--stat-color': stat.color } : undefined"
                    @click="stat.onClick && stat.onClick()"
                  >
                    <MIcon :name="stat.icon" class="text-[length:var(--text-body)]" />
                    <span
                      class="text-[length:var(--text-body)]! font-semibold tabular-nums group-hover:text-[color:var(--primary)]!"
                    >
                      {{ stat.count }}
                    </span>
                    <span
                      class="text-[length:var(--text-sm)]! detail-text-muted group-hover:text-[color:var(--primary)]! group-hover:underline group-hover:underline-offset-4"
                    >
                      {{ stat.label }}
                    </span>
                  </component>
                </template>
                <!-- Empty content renders no tooltip, so the inert stats stay
                     inert without a second branch of this markup. -->
                <template v-if="stat.hint">{{ stat.hint }}</template>
              </MTooltip>
            </div>

            <div class="flex shrink-0 items-center gap-2">
              <MTooltip placement="bottom">
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    :aria-label="t('copy')"
                    @click="copyLink"
                  >
                    <MIcon :name="copied ? 'check' : 'copy'" size="md" />
                  </MButton>
                </template>
                {{ copied ? t('copied') : t('click_to_copy') }}
              </MTooltip>
              <MTooltip placement="bottom">
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    :aria-label="t('print')"
                    @click="emit('print')"
                  >
                    <MIcon name="print" size="md" />
                  </MButton>
                </template>
                {{ t('print') }}
              </MTooltip>
            </div>
          </div>
        </div>

        <!-- A div, not a button: the row carries its own MButton control, and
             a button inside a button is invalid markup. -->
        <div
          v-if="reviewBanner"
          class="kb-review-banner mb-8 flex w-full items-center gap-3 rounded-lg border border-solid p-4"
          :class="`kb-review-banner--${reviewBanner.tone}`"
        >
          <span
            class="kb-review-banner__glyph flex size-10 shrink-0 items-center justify-center rounded-lg"
          >
            <MIcon :name="reviewBanner.icon" size="md" />
          </span>
          <span class="block min-w-0 flex-1">
            <span
              class="kb-review-banner__title block text-[length:var(--text-body)]! font-semibold"
            >
              {{ reviewBanner.title }}
            </span>
            <span
              v-if="reviewBanner.subtitle"
              class="kb-review-banner__subtitle mt-0.5 block truncate text-[length:var(--text-sm)]!"
            >
              {{ reviewBanner.subtitle }}
            </span>
          </span>
          <MButton v-if="reviewBanner.cta" class="shrink-0" @click="reviewsOpen = true">
            <MIcon name="comments" class="mr-1" />
            {{ reviewBanner.cta }}
          </MButton>
          <MButton
            v-else
            shape="circle"
            variant="transparent"
            :shadow="false"
            class="btn-unstyled shrink-0 text-[color:var(--detail-text-muted)]!"
            :aria-label="tc('review', 2)"
            @click="reviewsOpen = true"
          >
            <MIcon name="chevron-right" size="md" />
          </MButton>
        </div>

        <ArticleTab :resource="resource" :logged-in="loggedIn" hide-feedback />

        <div
          v-if="showFeedback"
          class="mt-8 border-0 border-t border-solid border-(--detail-border) pt-5"
        >
          <div class="mb-2.5 text-[length:var(--text-body)]! detail-text-muted">
            {{ t('your_feedback') }}
          </div>
          <RegisterFeedback
            :feedback-given="resource.hasGivenFeedback"
            :feedback="resource.isHelpfulFeedback"
            @like="emit('like')"
            @dislike="emit('dislike')"
            @removed="emit('feedback-removed')"
          />
        </div>

        <ReviewsDrawer
          v-if="fetchConversations"
          :open="reviewsOpen"
          :resource="resource"
          module-name="knowledge"
          :fetch-fn="fetchConversations"
          is-portal
          :count="reviewCount"
          :render-key="renderKey"
          @update:open="reviewsOpen = $event"
          @refresh="emit('refresh')"
        />
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import RegisterFeedback from '@/modules/knowledge/components/register-feedback.vue'
import ReviewsDrawer from './reviews-drawer.vue'
import ArticleTab from './tabs/article-tab.vue'
import ArticleNavigator from './tabs/article-navigator.vue'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'

defineOptions({ name: 'KnowledgePortalArticle' })

const props = defineProps({
  resource: { type: Object, required: true },
  loggedIn: { type: Boolean, default: false },
  fetchConversations: { type: Function, default: undefined },
  reviewCount: { type: Number, default: undefined },
  /** Cadence + grace period behind the review banner's subtitle. */
  reviewSchedule: { type: Object, default: undefined },
  renderKey: { type: Number, default: 0 },
})

const emit = defineEmits(['like', 'dislike', 'feedback-removed', 'print', 'refresh'])

const { t, tc, __t } = useI18n()

const scrollRef = ref(null)
const copied = ref(false)
const reviewsOpen = ref(false)
const COPIED_FEEDBACK_MS = 1500
let copiedTimer

function copyLink() {
  copyToClipboard(window.location.href)
  copied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
  }, COPIED_FEEDBACK_MS)
}

const metaEntries = computed(() => {
  const r = props.resource
  const entries = [
    { key: 'created', text: datetime(r.createdAt), suffix: `(${timeago(r.createdAt)})` },
  ]
  if (r.updatedAt) {
    entries.push({ key: 'updated', text: t('updated_on_date', { date: datetime(r.updatedAt) }) })
  }
  if (r.readTimeMin) {
    entries.push({ key: 'read-time', text: t('min_read_time', { time: r.readTimeMin }) })
  }
  if (r.folderName) {
    entries.push({ key: 'folder', icon: 'folder', text: r.folderName })
  }
  return entries
})

const stats = computed(() => {
  const r = props.resource
  const list = [
    { key: 'reads', icon: 'book-open', count: r.totalRead ?? 0, label: t('total_read') },
  ]
  if (props.reviewCount !== undefined && props.fetchConversations) {
    list.push({
      key: 'reviews',
      icon: 'comments',
      count: props.reviewCount,
      label: tc('review', 2),
      hint: t('read_the_reviews'),
      onClick: () => {
        reviewsOpen.value = true
      },
    })
  }
  list.push(
    {
      key: 'helpful',
      icon: 'thumbs-up',
      count: r.positiveFeedback ?? 0,
      label: __t('helpful'),
      color: 'var(--secondary-green)',
    },
    {
      key: 'not-helpful',
      icon: 'thumbs-down',
      count: r.negativeFeedback ?? 0,
      label: __t('not_helpful'),
      color: 'var(--secondary-red-dark)',
    }
  )
  return list
})

// Reviewers only. Once they have reviewed the prompt becomes an
// acknowledgement, keeping the thread reachable from where they last acted.
const reviewBanner = computed(() => {
  if (!props.fetchConversations || !props.resource.ableToAddReview) return null
  const count = props.reviewCount
  if (count === undefined) return null
  if (count > 0) {
    return {
      tone: 'done',
      icon: 'check',
      title: t('reviewed_article_thanks'),
      subtitle: tc('review_on_article', count, { count }),
    }
  }
  const sched = props.reviewSchedule
  return {
    tone: 'pending',
    icon: 'clipboard',
    title: t('asked_to_review_article'),
    subtitle: sched?.frequency
      ? tc('review_cadence_summary', sched.gracePeriod ?? 0, {
          frequency: tc(sched.frequency),
          days: sched.gracePeriod ?? 0,
        })
      : '',
    cta: t('add_review'),
  }
})

// Same gate article-tab applies to its own inline copy.
const showFeedback = computed(
  () => props.resource.status === 'published' && !props.resource.trashed && props.loggedIn
)
</script>

<style lang="less" scoped>
// The reference tints title, subtitle and glyph too, not just the wash. Both
// tones share one shape; only the token pair changes.
.kb-review-banner {
  background: color-mix(in srgb, var(--kb-banner-bg) 55%, var(--page-background-color)) !important;
  border-color: color-mix(in srgb, var(--kb-banner-fg) 24%, transparent) !important;

  .kb-review-banner__glyph {
    background: color-mix(in srgb, var(--kb-banner-fg) 8%, var(--kb-banner-bg));
    color: var(--kb-banner-fg);
  }

  .kb-review-banner__title {
    color: var(--kb-banner-fg);
  }

  .kb-review-banner__subtitle {
    color: color-mix(in srgb, var(--kb-banner-fg) 80%, transparent);
  }
}

.kb-review-banner--pending {
  --kb-banner-bg: var(--detail-tag-warning-bg);
  --kb-banner-fg: var(--detail-tag-warning-text);
}

.kb-review-banner--done {
  --kb-banner-bg: var(--secondary-green-lighter);
  --kb-banner-fg: var(--secondary-green);
}

// The reader column has no sidebar to stop the article's own max-width from
// re-centring it against the 760px measure.
:deep(.kb-article) {
  max-width: 100%;
}
:deep(.kb-article .ProseMirror) {
  font-size: var(--text-title);
  line-height: 1.75;
}
</style>
