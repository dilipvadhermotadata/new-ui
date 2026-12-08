<template>
  <div v-if="total > 0" id="pending-survey" class="box notification-support">
    <MPopover
      v-model:open="isOpen"
      trigger="click"
      placement="bottomRight"
      overlay-class-name="pending-survey-popover"
    >
      <template #trigger>
        <a href="javascript:;">
          <MBadge :count="total">
            <MButton
              id="pending-survey-btn"
              class="text-neutral-light admin-page-link"
              variant="transparent"
              :aria-label="tc('pending_survey', 2)"
            >
              <template #icon>
                <MIcon name="user-surveys" size="lg" />
              </template>
            </MButton>
          </MBadge>
        </a>
      </template>
      <template #content>
        <div class="pending-survey-panel flex flex-col">
          <div class="flex items-start justify-between gap-4 px-4 pt-4 pb-3">
            <div class="flex min-w-0 flex-col">
              <span class="truncate text-base font-600 text-neutral-dark">
                {{ tc('pending_survey_count', total) }}
              </span>
              <small class="truncate text-neutral-light">{{ t('survey_feedback_help') }}</small>
            </div>
            <MButton
              id="pending-survey-close-btn"
              shape="circle"
              variant="transparent"
              :shadow="false"
              :aria-label="t('close')"
              @click="isOpen = false"
            >
              <template #icon>
                <MIcon name="times" />
              </template>
            </MButton>
          </div>
          <FlotoScrollView class="max-h-[50vh]">
            <div
              v-for="item in items"
              :key="item.id"
              :id="`pending-survey-${item.id}`"
              class="pending-survey-item flex items-center justify-between gap-4 px-4 py-3"
              @click="openSurvey(item)"
            >
              <div class="flex min-w-0 flex-col">
                <span class="truncate font-600 text-neutral-dark" :title="item.name">
                  {{ item.name }}
                </span>
                <small class="truncate text-neutral-light">
                  {{ t('submit_by', { date: datetime(item.surveyEndDate) }) }}
                </small>
              </div>
              <MButton
                :id="`pending-survey-open-${item.id}`"
                class="shrink-0"
                :aria-label="t('take_survey')"
                @click.stop="openSurvey(item)"
              >
                {{ t('take_survey') }}
              </MButton>
            </div>
          </FlotoScrollView>
        </div>
      </template>
    </MPopover>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { getPendingSurveysApi } from './pending-survey-api'

defineOptions({
  name: 'PendingSurveySupport',
})

const router = useRouter()
const { t, tc } = useI18n()

const isOpen = ref(false)
const surveys = ref([])
const total = ref(0)

const items = computed(() =>
  [...surveys.value].sort((a, b) => (a.surveyEndDate || 0) - (b.surveyEndDate || 0))
)

function refresh() {
  return getPendingSurveysApi()
    .then(({ items: rows, total: count }) => {
      surveys.value = rows
      total.value = count
    })
    .catch(() => {
      surveys.value = []
      total.value = 0
    })
}

function openSurvey(item) {
  isOpen.value = false
  // The response page is a standalone LoginLayout route, so an in-tab push would
  // unmount the portal shell; fall back to it only when a blocker refuses the tab.
  const href = router.resolve({
    name: 'user-survey-response',
    query: { surveyId: item.id },
  }).href
  if (!window.open(href, '_blank')) {
    router.push(href)
  }
}

// The badge has to drop to zero when the user comes back from submitting in the
// survey tab; there is no push channel and an interval poll is too costly here.
function onVisibilityChange() {
  if (document.visibilityState !== 'visible') {
    return
  }
  refresh()
}

onMounted(() => {
  refresh()
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<style lang="less">
// The panel is edge-to-edge, so Ant's own popover padding has to go; it renders
// on body, so these rules cannot be scoped. The extra `-popover` class breaks
// the specificity tie with Ant's runtime-injected rule, which may load later.
.pending-survey-popover.@{ant-prefix}-popover {
  .@{ant-prefix}-popover-inner {
    padding: 0;
    overflow: hidden;
  }

  .pending-survey-panel {
    width: 30rem;
  }

  .pending-survey-item {
    cursor: pointer;
    border-top: 1px solid var(--border-color);

    // Inset rather than a border, so the accent costs the row no layout width.
    &:hover,
    &:focus-within {
      background-color: var(--dropdown-hover-bg);
      box-shadow: inset 3px 0 0 var(--primary);
    }
  }
}
</style>
