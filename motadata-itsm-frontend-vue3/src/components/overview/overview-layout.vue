<template>
  <div
    class="asset-overview flex flex-1 flex-col overflow-x-hidden"
    :class="{ 'asset-overview--banded': banded }"
  >
    <template v-for="section in sections" :key="section.id">
      <!-- Headline counters -->
      <div
        v-if="section.type === 'stats'"
        class="overview-grid overview-stats"
        :class="section.columns ? gridClass(section) : 'overview-grid--stats'"
      >
        <!-- Read-only tiles: the reference gives the counters no link of their
             own, only the cards below them and the related-record chips. -->
        <template v-for="cell in statCells(section)" :key="cell.id">
          <!-- Related-records chips default to the row's last cell, so five
               counters and the chips fill two full rows; `related.after` moves it. -->
          <MCard
            v-if="cell.related"
            class="overview-card overview-stat overview-stat-related"
            :class="{ 'overview-stat-related--wide': cell.related.wide }"
          >
            <div class="overview-stat-head">
              <IconTile icon="lucide-activity" icon-size="sm" tone="info" :radius="10" />
              <span class="overview-stat-label">{{ cell.related.title }}</span>
            </div>
            <div v-if="cell.related.chips.length" class="overview-chips">
              <MButton
                v-for="chip in cell.related.chips"
                :key="chip.id"
                variant="default"
                :shadow="false"
                class="overview-chip"
                :class="{ 'is-clickable': chip.tab }"
                @click="chip.tab && emit('navigate', chip.tab)"
              >
                <IconTile
                  :icon="chip.icon || 'lucide-ticket'"
                  icon-size="sm"
                  :size="20"
                  :color="chip.color || 'var(--primary)'"
                />
                <span class="overview-chip-count" :style="{ color: chip.color }">
                  {{ chip.count }}
                </span>
                <span class="overview-chip-label">{{ chip.label }}</span>
              </MButton>
            </div>
            <div v-else class="overview-empty">{{ NO_VALUE }}</div>
          </MCard>
          <MCard v-else class="overview-card overview-stat">
            <div class="overview-stat-head">
              <IconTile
                :icon="cell.card.icon"
                icon-size="sm"
                :tone="statTone(cell.card.tone)"
                :radius="10"
              />
              <span class="overview-stat-label">{{ cell.card.label }}</span>
            </div>
            <div
              class="overview-stat-value"
              :class="[toneClass(cell.card.tone), { 'is-empty': isEmpty(cell.card.value) }]"
            >
              <!-- nosemgrep: semgrep.no-value-in-template -->
              {{ cell.card.value }}
              <span v-if="cell.card.unit" class="overview-stat-unit">{{ cell.card.unit }}</span>
            </div>
            <div class="overview-stat-hint">{{ cell.card.hint }}</div>
            <!-- A shortcut revealed on hover (e.g. consumable "Add Stock"); the
                 counter itself still doesn't navigate. -->
            <MButton
              v-if="cell.card.action"
              variant="primary"
              size="small"
              class="overview-stat-action flex! items-center"
              @click="emit('navigate', cell.card.action.tab)"
            >
              <MIcon name="lucide-plus" size="sm" />
              <span>{{ cell.card.action.label }}</span>
            </MButton>
          </MCard>
        </template>
      </div>

      <!-- Counted links out to related records -->
      <MCard v-else-if="section.type === 'chips'" class="overview-card">
        <template #header>
          <h3 class="overview-card-title">{{ section.title }}</h3>
        </template>
        <div v-if="section.chips.length" class="overview-chips">
          <MButton
            v-for="chip in section.chips"
            :key="chip.id"
            variant="default"
            :shadow="false"
            class="overview-chip"
            :class="{ 'is-clickable': chip.tab }"
            @click="chip.tab && emit('navigate', chip.tab)"
          >
            <IconTile
              :icon="chip.icon || 'lucide-ticket'"
              icon-size="sm"
              :size="20"
              :color="chip.color || 'var(--primary)'"
            />
            <span class="overview-chip-count" :style="{ color: chip.color }">
              {{ chip.count }}
            </span>
            <span class="overview-chip-label">{{ chip.label }}</span>
          </MButton>
        </div>
        <div v-else class="overview-empty">{{ NO_VALUE }}</div>
      </MCard>

      <!-- Fact cards: label/value rows, or big-number tiles -->
      <div v-else-if="section.type === 'cards'" class="overview-grid" :class="gridClass(section)">
        <MCard v-for="card in section.cards" :key="card.id" class="overview-card">
          <template #header>
            <h3 class="overview-card-title">{{ card.title }}</h3>
          </template>
          <template v-if="card.tab" #extra>
            <FlotoAnchorLink
              class="overview-view-more"
              :aria-label="card.title"
              @click="emit('navigate', card.tab)"
            >
              {{ card.linkLabel || t('view_more') }}
              <MIcon name="chevron-right" size="md" />
            </FlotoAnchorLink>
          </template>
          <div
            v-if="card.rows"
            class="overview-rows"
            :class="{ 'overview-rows--split': card.split }"
          >
            <div v-for="row in card.rows" :key="row.label" class="overview-row">
              <span class="overview-row-label text-ellipsis">{{ row.label }}</span>
              <span
                class="overview-row-value text-ellipsis"
                :class="[toneClass(row.tone), { 'is-empty': isEmpty(row.value) }]"
                :title="String(row.value)"
              >
                <!-- nosemgrep: semgrep.no-value-in-template -->
                {{ row.value }}
              </span>
            </div>
          </div>
          <div v-if="card.tiles" class="overview-tiles">
            <div v-for="tile in card.tiles" :key="tile.label" class="overview-tile">
              <div class="overview-tile-label text-ellipsis">{{ tile.label }}</div>
              <div
                class="overview-tile-value text-ellipsis"
                :class="[toneClass(tile.tone), { 'is-empty': isEmpty(tile.value) }]"
              >
                <!-- nosemgrep: semgrep.no-value-in-template -->
                {{ tile.value }}
              </div>
            </div>
          </div>
        </MCard>
      </div>

      <!-- Mini charts (donut / bar / horizontal progress) with a total and a
           legend — each card fetches and owns its own numbers upstream; this
           only renders whatever the section descriptor already resolved.
           Matches the prototype's plain bordered-div card chrome (not MCard's
           antd head/body) — see reference/*.html px-for-px measurements. -->
      <div
        v-else-if="section.type === 'breakdown'"
        class="overview-grid"
        :class="gridClass(section)"
      >
        <div v-for="card in section.cards" :key="card.id" class="ob-card">
          <div class="ob-card-head">
            <IconTile
              v-if="card.icon"
              :icon="card.icon"
              icon-size="sm"
              :radius="10"
              :color="card.color || 'var(--primary)'"
            />
            <span class="ob-card-title">{{ card.title }}</span>
            <!-- The same anchor the fact cards use for "View more" — a link, not
                 a button wearing a dozen overrides to look like one. -->
            <FlotoAnchorLink
              v-if="card.tab"
              class="overview-view-more ml-auto"
              :aria-label="card.title"
              @click="emit('navigate', card.tab)"
            >
              {{ card.linkLabel || t('view_more') }}
              <MIcon name="chevron-right" size="md" />
            </FlotoAnchorLink>
          </div>
          <!-- `custom`: the module renders the body itself (vulnerability's
               endpoint preview) while keeping this card's head chrome, so it
               can sit in the same grid row as a donut card. -->
          <!-- A card's numbers arrive on their own request, so it holds its own
               skeleton; `total: null` alone can't tell loading from a failed fetch. -->
          <div v-if="card.loading" class="ob-body flex items-center gap-6" aria-busy="true">
            <div
              v-if="card.variant === 'donut' || card.variant === 'custom'"
              class="skeleton-bone size-28 shrink-0 rounded-full"
            />
            <div class="flex min-w-0 flex-1 flex-col gap-4">
              <div v-if="card.variant !== 'donut'" class="skeleton-bone h-6 w-1/4 rounded" />
              <div
                v-for="n in 3"
                :key="n"
                class="skeleton-bone h-3 rounded"
                :class="BONE_WIDTHS[n - 1]"
              />
            </div>
          </div>
          <div v-else-if="card.variant === 'custom'" class="ob-body ob-body--donut">
            <slot :name="card.id" />
          </div>
          <div
            v-else-if="card.total !== null && card.variant === 'donut'"
            class="ob-body ob-body--donut"
          >
            <div class="ob-donut">
              <MiniDonutChart :values="donutValues(card.legend)" />
              <div class="ob-donut-center">
                <div class="ob-donut-total">{{ card.total }}</div>
                <div class="ob-donut-label">{{ t('total') }}</div>
              </div>
            </div>
            <div class="ob-legend">
              <div v-for="entry in card.legend" :key="entry.label" class="ob-legend-row">
                <span class="ob-legend-dot" :style="{ background: entry.color }" />
                <span class="ob-legend-label" :title="entry.label">{{ entry.label }}</span>
                <span class="ob-legend-count">{{ entry.count }}</span>
              </div>
            </div>
          </div>
          <div v-else-if="card.total !== null" class="ob-body ob-body--linear">
            <!-- Number and label sit inline on a shared baseline, as the
                 reference has them — not stacked inside a tinted block. -->
            <div class="ob-stat-box">
              <span class="ob-stat-box-value">{{ card.total }}</span>
              <span class="ob-stat-box-label">{{ card.totalLabel || t('total') }}</span>
            </div>
            <MiniBarChart v-if="card.variant === 'bar'" :bars="barRows(card.legend)" />
            <MiniProgressList v-else :rows="barRows(card.legend)" />
          </div>
          <div v-else class="overview-empty">{{ NO_VALUE }}</div>
        </div>
      </div>

      <!-- Anything an asset type has to render itself (users, location, …) -->
      <slot v-else :name="section.id" />
    </template>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import IconTile from '@/components/icon-tile.vue'
import { NO_VALUE } from './overview-helpers'
import MiniDonutChart from './mini-donut-chart.vue'
import MiniBarChart from './mini-bar-chart.vue'
import MiniProgressList from './mini-progress-list.vue'

defineOptions({ name: 'AssetOverviewLayout' })

defineProps({
  // Ordered section descriptors; see overview-helpers.js for the shapes.
  sections: { type: Array, default: () => [] },
  /** Section-card chrome (header band, hairline, padded body); off = plain cards. */
  banded: { type: Boolean, default: true },
})

const emit = defineEmits(['navigate'])

const { t } = useI18n()

const isEmpty = (value) => value === NO_VALUE

const BONE_WIDTHS = ['w-full', 'w-4/5', 'w-3/5']

// Counters in order, with the related-records card spliced in at
// `related.after` (default: last).
const statCells = (section) => {
  const cells = (section.cards || []).map((card) => ({ id: card.id, card }))
  if (section.related) {
    const at = section.related.after ?? cells.length
    cells.splice(at, 0, { id: '__related', related: section.related })
  }
  return cells
}

// Only the semantic ramps tint the stat's icon box; anything else keeps the
// neutral brand fill the tiles had before a tone was ever set.
const STAT_TONES = ['success', 'warning', 'error', 'info', 'purple', 'orange']
const statTone = (tone) => (STAT_TONES.includes(tone) ? tone : 'muted')

const toneClass = (tone) =>
  ({
    success: 'text-success',
    warning: 'text-warning',
    error: 'text-error',
    info: 'text-info',
    purple: 'text-purple',
    orange: 'text-orange',
  })[tone] || ''

// A card hidden by permissions must not leave a dead column behind — narrow
// the grid to however many cards actually render.
const gridClass = (section) => {
  const count = (section.cards || []).length || section.columns
  return (
    {
      1: 'overview-grid--one',
      2: 'overview-grid--two',
      3: 'overview-grid--three',
      4: 'overview-grid--four',
    }[Math.min(section.columns, count)] || 'overview-grid--stats'
  )
}

const donutValues = (legend) =>
  (legend || []).map((entry) => ({ value: entry.count || 0, color: entry.color }))

const barRows = (legend) =>
  (legend || []).map((entry) => ({
    label: entry.label,
    count: entry.count || 0,
    color: entry.color,
  }))
</script>
