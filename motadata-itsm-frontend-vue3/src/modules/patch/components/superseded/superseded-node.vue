<template>
  <div class="superseded-node relative w-[208px]">
    <!-- Card click expands a collapsed branch, otherwise it zooms the camera to
         the card; the badge is the only thing that collapses. -->
    <div
      class="superseded-node__card flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors"
      @click="data.onCardClick?.()"
    >
      <span
        class="superseded-node__icon flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
      >
        <MIcon name="package" size="md" />
      </span>
      <div class="min-w-0 flex-1 text-left">
        <!-- leading-tight keeps three lines inside the layout's 62px NODE_HEIGHT. -->
        <div class="flex items-center gap-1.5">
          <span
            class="superseded-node__kb truncate text-[length:var(--text-sm)] font-semibold leading-tight"
          >
            {{ data.kbId || '---' }}
          </span>
        </div>
        <div
          v-if="data.title"
          class="superseded-node__title truncate text-[length:var(--text-caption)] leading-tight"
        >
          {{ data.title }}
        </div>
        <div
          v-if="releaseDate"
          class="truncate text-[length:var(--text-micro)] leading-tight text-[var(--neutral-light)]"
          data-test="superseded-node-date"
        >
          {{ releaseDate }}
        </div>
      </div>
    </div>

    <!-- TODO: add a Build row once the superseded API returns the OS build. -->
    <GraphNodeHoverCard
      :open="Boolean(data.hovered)"
      :id="data.kbId"
      :title="data.title"
      :rows="hoverRows"
    >
      <template #icon>
        <MIcon name="package" size="sm" />
      </template>
    </GraphNodeHoverCard>

    <MTooltip v-if="data.childCount">
      <template #trigger>
        <!-- `!` throughout: MButton's primary variant sets size, colour and
             border with !important of its own, and a layered !important utility
             is what out-ranks it. The ring punches the pill out of the card edge
             it overlaps. -->
        <MButton
          :shadow="false"
          class="!absolute !-right-2 !-top-2 !flex !h-5 !w-auto !min-w-5 !items-center !justify-center !rounded-full !border-0 !bg-primary !px-1 !text-[length:var(--text-micro)] !leading-none !text-[var(--primary-contrast-text)] !shadow-[0_0_0_2px_var(--page-background-color)] !transition-colors font-semibold hover:!bg-[var(--neutral-darker)]"
          @click.stop="data.onToggle?.()"
        >
          {{ data.expanded ? '−' : data.childCount }}
        </MButton>
      </template>
      {{ data.expanded ? t('collapse') : t('expand') }}
    </MTooltip>

    <GraphHandles />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@filters/datetime'
import {
  patchCategoryOptions,
  patchSeverityColor,
  patchSeverityOptions,
} from '@/modules/patch/helpers/options-map'
import GraphHandles from '@/components/graph/graph-handles.vue'
import GraphNodeHoverCard from '@/components/graph/graph-node-hover-card.vue'

defineOptions({ name: 'SupersededNode' })

const props = defineProps({
  data: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()

const SEVERITY_LABEL = Object.fromEntries(patchSeverityOptions().map((o) => [o.key, o.text]))
const SEVERITY_COLOR = patchSeverityColor()
const CATEGORY_LABEL = Object.fromEntries(patchCategoryOptions().map((o) => [o.key, o.text]))

// The backend sends 0 when a patch has no release date.
const releaseDate = computed(() => (props.data.releaseDate ? datetime(props.data.releaseDate) : ''))

const hoverRows = computed(() => {
  const { severity, category } = props.data
  return [
    severity && {
      key: 'severity',
      label: tc('severity'),
      value: SEVERITY_LABEL[severity] || severity,
      color: SEVERITY_COLOR[severity] || 'var(--neutral-regular)',
    },
    category && {
      key: 'category',
      label: tc('category'),
      value: CATEGORY_LABEL[category] || category,
    },
    releaseDate.value && {
      key: 'releaseDate',
      label: tc('release_date'),
      value: releaseDate.value,
    },
  ].filter(Boolean)
})
</script>

<style lang="less" scoped>
// Colour only: Tailwind never generates arbitrary text/border colour utilities
// in this project, so themed colours have to live in CSS.
.superseded-node {
  &__card {
    background: var(--page-background-color);
    border-color: var(--border-color);
    box-shadow: var(--shadow-feature-card);

    &:hover {
      border-color: var(--primary);
    }
  }

  &__icon {
    color: var(--page-background-color);
    background: var(--neutral-light);
  }

  &__kb {
    color: var(--text-color-common-link);
  }

  &__title {
    color: var(--text-color-common-secondary);
  }
}
</style>
