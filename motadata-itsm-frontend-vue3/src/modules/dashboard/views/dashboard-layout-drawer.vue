<template>
  <FlotoDrawer :open="open" width="32%" @hide="$emit('update:open', false)">
    <template #title>{{ t('dashboard_layout') }}</template>

    <div>
      <h4 class="m-0 mb-2 text-body font-semibold text-regular">
        {{ t('apply_to') }}
      </h4>
      <MRadioGroup
        variant="white"
        v-model="applyToAll"
        as-button
        class="whitespace-nowrap"
        :options="scopeOptions"
      />
      <p
        class="flex items-center mt-2 mb-4 px-2.5 py-2 rounded-md text-sm text-neutral-regular bg-[var(--nav-hover-bg)]"
      >
        <MIcon name="info-circle" size="xs" class="mr-1" />
        {{ applyToAll ? t('layout_scope_all_hint') : t('layout_scope_current_hint') }}
      </p>

      <MRow :gutter="16">
        <MCol v-for="field in sliderFields" :key="field.key" :size="6">
          <FlotoFormItem :id="field.id" :label="field.label">
            <template #label-extra>
              <MTooltip>
                <template #trigger>
                  <MIcon name="info-circle" size="md" class="ml-1 text-muted" />
                </template>
                {{ field.hint }}
              </MTooltip>
            </template>
            <SliderWithValue
              v-model="form[field.key]"
              :min="field.min"
              :max="field.max"
              :step="field.step"
              :marks="field.marks"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <h4 class="m-0 mb-2 text-body font-semibold text-regular">
        {{ t('live_preview') }}
      </h4>
      <!-- gap, row height and title size mirror the live board values via custom props -->
      <div
        class="grid grid-cols-2 gap-x-[var(--preview-h-gap)] gap-y-[var(--preview-v-gap)] p-4 rounded-md border border-line"
        :style="previewStyle"
      >
        <div
          v-for="tile in previewTiles"
          :key="tile.kind"
          class="flex flex-col overflow-hidden h-[var(--preview-row-height)] rounded-md bg-[var(--common-widget-bg)] border border-line"
        >
          <span
            class="flex-none overflow-hidden text-ellipsis whitespace-nowrap px-3 py-2 bg-(--widget-header-bg) border-b border-line text-[length:var(--preview-title-size)] font-semibold text-regular"
          >
            {{ tile.title }}
          </span>
          <FlotoChartWireframe :kind="tile.kind" />
        </div>
      </div>
    </div>

    <template #actions="{ hide }">
      <!-- .actions is justify-end, so mr-auto is what pins reset to the far left -->
      <MButton
        id="reset-layout-btn"
        variant="transparent"
        class="ml-4 mr-auto"
        @click="form = { ...LAYOUT_DEFAULTS }"
      >
        <MIcon name="rotate-ccw" size="sm" class="mr-1" />
        {{ t('reset') }}
      </MButton>
      <MButton id="cancel-layout-btn" variant="default" class="mr-2" @click="hide">
        {{ tc('cancel') }}
      </MButton>
      <MButton id="apply-layout-btn" variant="primary" @click="handleApply(hide)">
        {{ applyToAll ? t('apply_to_all_dashboards') : t('apply') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  useDashboardLayoutSettings,
  LAYOUT_DEFAULTS,
  TITLE_FONT_SIZES,
} from '../composables/useDashboardLayoutSettings'
import SliderWithValue from '../components/slider-with-value.vue'

defineOptions({ name: 'DashboardLayoutDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  dashboardId: { type: [String, Number], default: undefined },
})

const emit = defineEmits(['update:open'])

const { t, tc } = useI18n()
const { settingsFor, hasOverride, applySettings } = useDashboardLayoutSettings()

const fontSizeMarks = { 0: 'S', 1: 'M', 2: 'L' }
const applyToAll = ref(true)
const form = ref({ ...LAYOUT_DEFAULTS })

const scopeOptions = computed(() => [
  { value: true, text: t('all_dashboards') },
  { value: false, text: t('this_dashboard_only') },
])

const sliderFields = computed(() => [
  {
    key: 'titleSize',
    id: 'widget-title-size',
    label: t('header_font_size'),
    hint: t('header_font_size_hint'),
    min: 0,
    max: 2,
    step: 1,
    marks: fontSizeMarks,
  },
  {
    key: 'hGap',
    id: 'horizontal-gap',
    label: t('horizontal_gap'),
    hint: t('horizontal_gap_hint'),
    min: 0,
    max: 32,
    step: 1,
  },
  {
    key: 'vGap',
    id: 'vertical-gap',
    label: t('vertical_gap'),
    hint: t('vertical_gap_hint'),
    min: 0,
    max: 32,
    step: 1,
  },
  {
    key: 'rowHeight',
    id: 'row-height',
    label: t('row_height'),
    hint: t('row_height_hint'),
    min: 80,
    max: 240,
    step: 10,
  },
])

const previewTiles = computed(() => [
  { kind: 'line', title: t('open_requests') },
  { kind: 'donut', title: t('by_priority') },
  { kind: 'hbar', title: t('by_status') },
  { kind: 'stack', title: t('status_by_priority') },
])

const previewStyle = computed(() => ({
  '--preview-h-gap': `${form.value.hGap}px`,
  '--preview-v-gap': `${form.value.vGap}px`,
  // unscaled: the chart area is the chosen row height, so dragging the slider visibly
  // grows the tiles; 40px is the tile header on top
  '--preview-row-height': `${form.value.rowHeight + 40}px`,
  '--preview-title-size': TITLE_FONT_SIZES[form.value.titleSize],
}))

const handleApply = (hide) => {
  applySettings(form.value, { allDashboards: applyToAll.value, dashboardId: props.dashboardId })
  hide()
}

watch(
  () => [props.open, props.dashboardId],
  ([open]) => {
    if (!open) return
    applyToAll.value = !hasOverride(props.dashboardId)
    form.value = settingsFor(props.dashboardId)
  },
  { immediate: true }
)
</script>
