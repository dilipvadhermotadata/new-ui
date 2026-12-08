<template>
  <div class="timeline-container">
    <div class="timeline-wrapper">
      <!-- Progress Bar Container -->
      <div class="progress-bar-container">
        <!-- Colored segments when at least two milestones are available -->
        <template v-if="hasSegments">
          <div
            v-for="(segment, index) in segments"
            :key="index"
            class="progress-segment"
            :style="{
              left: `${calculatePosition(segment.start)}%`,
              width: `${calculatePosition(segment.end) - calculatePosition(segment.start)}%`,
              backgroundColor: segment.color,
            }"
          />
        </template>
        <!-- Neutral empty bar when fewer than two milestones -->
        <template v-else>
          <div
            class="progress-segment"
            :style="{
              left: '0%',
              width: '100%',
              backgroundColor: '#e5e7eb',
            }"
          />
        </template>
      </div>

      <!-- Current Date Marker -->
      <MTooltip :title="datetime(now.getTime(), _, false)">
        <template #trigger>
          <div
            v-if="hasMilestones && currentPosition >= 0 && currentPosition <= 100"
            class="current-marker"
            :style="{
              left: `${currentPosition}%`,
            }"
          >
            <!-- <div class="current-phase-badge">{{ currentPhase }}</div> -->
            <div class="w-3 h-3 rounded-full bg-secondary-red shadow-sm"></div>
            <div class="marker-line"></div>
          </div>
        </template>
      </MTooltip>

      <!-- Milestone Markers and Labels -->
      <template v-if="hasMilestones">
        <div
          v-for="(milestone, index) in displayMilestones"
          :key="index"
          class="milestone-container"
          :style="{
            left: `${calculatePosition(milestone.date)}%`,
          }"
        >
          <div
            class="milestone-connector"
            :style="{
              height: getConnectorHeight(milestone.stackLevel),
            }"
          ></div>
          <!-- Date and Label -->
          <div
            :class="['milestone-info', getMilestoneLabelClass(index)]"
            :style="{
              left: getMilestoneLabelPosition(index),
              transform: getMilestoneLabelTransform(index),
              top: getMilestoneLabelTop(milestone.stackLevel),
            }"
          >
            <div class="milestone-date">
              {{ milestone.date ? datetime(milestone.date.getTime(), _, false) : '' }}
            </div>
            <div class="milestone-label">
              {{ milestone.label }}
            </div>
          </div>
        </div>
      </template>

      <!-- Missing data hint -->
      <div v-if="milestones.length === 1" class="missing-data-note">
        {{ t('further_lifecycle_data_not_available') }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { computed } from 'vue'

const { t } = useI18n()

const props = defineProps({
  // Canonical props
  releaseDate: { type: [Number, String, Date], default: null },
  endOfActiveSupport: { type: [Number, String, Date], default: null },
  endOfExtendedSupport: { type: [Number, String, Date], default: null },
  endOfLife: { type: [Number, String, Date], default: null },
  discontinuedDate: { type: [Number, String, Date], default: null },
  longTermSupportFrom: { type: [Number, String, Date], default: null },
  ltsSupport: { type: Boolean, default: false },
  endOfActiveSupportDate: { type: [Number, String, Date], default: null },
  endOfExtendedSupportDate: { type: [Number, String, Date], default: null },
  endOfLifeDate: { type: [Number, String, Date], default: null },
  longTermSupportDate: { type: [Number, String, Date], default: null },
})

const toDate = (d) => {
  if (d === null || d === undefined) return null
  if (d === 0 || d === '0') return null
  let input = d
  if (!(d instanceof Date)) {
    // Normalize numeric timestamps (seconds vs milliseconds)
    if (typeof d === 'number') {
      if (Math.abs(d) < 1e11) {
        input = d * 1000
      }
    }
  }
  const val = d instanceof Date ? d : new Date(input)
  return isNaN(val) ? null : val
}

// Phase labels and priority
const LABELS = {
  RELEASE: t('release'),
  EOAS: t('end_of_active_support'),
  EOES: t('end_of_extended_support'),
  EOL: t('end_of_life'),
}
const LABEL_ORDER = ['RELEASE', 'EOAS', 'EOES', 'EOL']

const importantDates = computed(() => {
  const rel = toDate(props.releaseDate)
  const eoas = toDate(props.endOfActiveSupport) || toDate(props.endOfActiveSupportDate)
  const eoes =
    toDate(props.endOfExtendedSupport) ||
    toDate(props.endOfExtendedSupportDate) ||
    toDate(props.longTermSupportDate)
  const eol =
    toDate(props.endOfLife) || toDate(props.endOfLifeDate) || toDate(props.longTermSupportDate)
  return { rel, eoas, eoes, eol }
})

const milestones = computed(() => {
  const { rel, eoas, eoes, eol } = importantDates.value
  const raw = []
  if (rel) raw.push({ type: 'RELEASE', date: rel })
  if (eoas) raw.push({ type: 'EOAS', date: eoas })
  if (eoes) raw.push({ type: 'EOES', date: eoes })
  if (eol) raw.push({ type: 'EOL', date: eol })

  // If nothing, return empty
  if (raw.length === 0) return []

  // Group by exact date (ms) and combine labels in defined order
  const map = new Map()
  for (const item of raw) {
    const key = item.date.getTime()
    if (!map.has(key)) {
      map.set(key, { date: item.date, types: new Set([item.type]) })
    } else {
      map.get(key).types.add(item.type)
    }
  }

  const combined = Array.from(map.values())
    .sort((a, b) => a.date - b.date)
    .map((entry) => {
      const ordered = LABEL_ORDER.filter((t) => entry.types.has(t))
      return {
        date: entry.date,
        types: ordered,
        label: ordered.map((t) => LABELS[t]).join(' / '),
      }
    })

  return combined
})

const STACK_THRESHOLD_PERCENT = 6
const LABEL_TOP_BASE = 32
const LABEL_STACK_GAP = 50

const displayMilestones = computed(() => {
  if (!milestones.value.length) return []
  const stacked = []
  for (let i = 0; i < milestones.value.length; i++) {
    const milestone = milestones.value[i]
    let stackLevel = 0
    if (i > 0) {
      const prev = stacked[i - 1]
      const prevPos = calculatePosition(prev.date)
      const currentPos = calculatePosition(milestone.date)
      const positionDiff = Math.abs(currentPos - prevPos)
      if (positionDiff <= STACK_THRESHOLD_PERCENT) {
        stackLevel = (prev.stackLevel + 1) % 2
      }
    }
    stacked.push({ ...milestone, stackLevel })
  }
  return stacked
})

const hasMilestones = computed(() => milestones.value.length > 0)
const hasSegments = computed(() => milestones.value.length >= 2)

const startDate = computed(() => (hasMilestones.value ? milestones.value[0].date : new Date()))
const endDate = computed(() =>
  hasMilestones.value ? milestones.value[milestones.value.length - 1].date : new Date()
)
const now = new Date()
const currentPosition = computed(() => calculatePosition(now))

const calculatePosition = (date) => {
  const total = endDate.value - startDate.value
  const current = date - startDate.value
  if (total <= 0) return 0
  return Math.max(0, Math.min(100, (current / total) * 100))
}

// Determine phase at a given time t
const getPhaseAt = (t) => {
  const { rel, eoas, eoes, eol } = importantDates.value
  if ((eol && t >= eol) || (eoes && t >= eoes && (!eol || t < eol))) return 'End of Life'
  if (eoas && t >= eoas && (!eoes || t < eoes)) return 'Extended Support'
  if (rel && t >= rel) return 'Active Support'
  return ''
}

const PHASE_COLORS = {
  'Active Support': 'var(--secondary-green)',
  'Extended Support': 'var(--secondary-yellow)',
  'End of Life': 'var(--neutral-regular)',
}

const segments = computed(() => {
  if (!hasSegments.value) return []
  const segs = []
  for (let i = 0; i < milestones.value.length - 1; i++) {
    const start = milestones.value[i].date
    const end = milestones.value[i + 1].date
    const probe = new Date(start.getTime() + 1)
    const phase = getPhaseAt(probe)
    segs.push({
      start,
      end,
      phase,
      color: PHASE_COLORS[phase] || `var(--neutral-regular)`,
    })
  }
  return segs
})

const currentPhase = computed(() => getPhaseAt(now))

const ALIGNMENT_THRESHOLD = {
  start: 12,
  end: 88,
}

const getMilestoneAlignment = (index) => {
  const milestone = displayMilestones.value[index]
  if (!milestone) return 'center'
  const position = calculatePosition(milestone.date)
  if (position <= ALIGNMENT_THRESHOLD.start) return 'start'
  if (position >= ALIGNMENT_THRESHOLD.end) return 'end'
  return 'center'
}

const getMilestoneLabelPosition = (index) => {
  const alignment = getMilestoneAlignment(index)
  if (alignment === 'start' || alignment === 'end') return '0'
  return '50%'
}

const getMilestoneLabelTransform = (index) => {
  const alignment = getMilestoneAlignment(index)
  if (alignment === 'start') return 'translateX(0)'
  if (alignment === 'end') return 'translateX(-100%)'
  return 'translateX(-50%)'
}

const getMilestoneLabelTop = (stackLevel = 0) =>
  `${LABEL_TOP_BASE + stackLevel * LABEL_STACK_GAP}px`
const getConnectorHeight = (stackLevel = 0) =>
  `${LABEL_TOP_BASE - 6 + stackLevel * LABEL_STACK_GAP}px`

const getMilestoneLabelClass = (index) => {
  const alignment = getMilestoneAlignment(index)
  if (alignment === 'start') return 'milestone-info--start'
  if (alignment === 'end') return 'milestone-info--end'
  return ''
}
</script>

<style scoped>
.timeline-container {
  width: 100%;
  margin: 0 auto;
}

.timeline-title {
  font-size: 1.5rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
  color: #1f2937; /* nosemgrep: no-hardcoded-colors */
}

.timeline-description {
  color: #6b7280; /* nosemgrep: no-hardcoded-colors */
  margin-bottom: 3rem;
  font-size: 0.875rem;
}

.timeline-wrapper {
  position: relative;
  padding-top: 0.5rem;
  padding-bottom: 6rem;
}

.progress-bar-container {
  position: relative;
  height: 12px;
  border-radius: 8px;
  overflow: hidden;
}

.progress-segment {
  position: absolute;
  height: 100%;
}

.current-phase-badge {
  position: absolute;
  top: 26px;
  left: 50%;
  transform: translateX(-50%);
  background: #111827;
  color: var(--page-background-color);
  font-size: 0.6875rem;
  padding: 2px 6px;
  border-radius: 10px;
  white-space: nowrap;
}

.current-marker {
  position: absolute;
  top: -4px;
  transform: translateX(-50%);
  z-index: 10;
}

.marker-dot {
  width: 10px;
  height: 10px;
  background-color: var(--secondary-red);
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.marker-line {
  position: absolute;
  width: 2px;
  height: 14px;
  background-color: var(--secondary-red);
  left: 50%;
  transform: translateX(-50%);
  top: 10px;
}

.milestone-container {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  width: 0;
}

.milestone-connector {
  position: absolute;
  width: 1px;
  background-color: var(--neutral-lighter);
  left: 0;
  right: 0;
  margin: 0 auto;
  opacity: 0.5;
  top: 20px;
}

.milestone-info {
  position: absolute;
  top: 30px;
  white-space: nowrap;
  text-align: center;
}

.milestone-info--start {
  text-align: left;
}

.milestone-info--end {
  text-align: right;
}

.milestone-date {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
  text-align: inherit;
}

.milestone-label {
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--color-text);
  text-align: inherit;
  margin-top: 0.125rem;
}

.missing-data-note {
  margin-top: 50px;
  font-size: 0.8125rem;
  color: #6b7280; /* nosemgrep: no-hardcoded-colors */
}

.stack-note {
  margin-top: 4px;
  font-size: 0.75rem;
  color: #94a3b8; /* nosemgrep: no-hardcoded-colors */
  font-style: italic;
}

.out-of-range-note {
  margin-top: 8px;
  font-size: 0.8125rem;
  color: #6b7280; /* nosemgrep: no-hardcoded-colors */
}
</style>
