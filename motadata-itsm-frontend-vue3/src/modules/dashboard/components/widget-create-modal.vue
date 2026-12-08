<template>
  <MModal
    :open="open"
    :width="modalWidth"
    centered
    closable
    overlay-class-name="widget-create-modal backdrop-dim"
    @cancel="handleCancel"
    @hide="handleCancel"
  >
    <template #trigger><span /></template>
    <template #title>
      <div class="flex items-center justify-between">
        <span class="font-semibold text-regular">
          {{ t(isEdit ? 'edit_type' : 'create_type', { type: titleTypeLabel }) }}
        </span>
        <MTooltip v-if="!readonly">
          <template #trigger>
            <MButton
              variant="transparent"
              :shadow="false"
              class="small-icon-button"
              :aria-label="t('reset')"
              :disabled="processing"
              @click="reset"
            >
              <MIcon name="rotate-ccw" size="md" />
            </MButton>
          </template>
          {{ t('reset') }}
        </MTooltip>
      </div>
    </template>

    <FlotoForm ref="formRef" @submit="handleSubmit">
      <template #submit><span /></template>
      <!-- fixed height so the frame never jumps while the form grows; panes scroll
           instead. The subtracted px are the modal's own header + footer + body padding
           plus the 15px gutter it keeps from the viewport on every side. -->
      <div class="flex gap-4 min-h-0 h-[calc(100vh-197px)]">
        <div class="flex flex-1 flex-col gap-3 min-w-0">
          <div v-if="!isEdit" class="flex items-center gap-2">
            <CustomTabs
              :model-value="activeType"
              :tabs="TYPES"
              bare
              @update:modelValue="switchType"
            />
          </div>
          <div
            class="relative flex flex-1 flex-col gap-2 items-center justify-center min-h-0 rounded-[10px] border border-line"
          >
            <!-- the tooltip wraps its trigger in a positioned span, so the corner
                 placement lives on this wrapper rather than on the button -->
            <div
              v-if="activeType === 'widget' || activeType === 'kpi'"
              class="absolute top-3 right-3 z-1"
            >
              <MTooltip>
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    :aria-label="t('preview')"
                    :loading="previewLoading"
                    :disabled="previewLoading"
                    @click="loadPreview"
                  >
                    <MIcon v-if="!previewLoading" name="refresh-cw" size="md" />
                  </MButton>
                </template>
                {{ t('preview') }}
              </MTooltip>
            </div>
            <!-- a saved widget can be previewed for real; an unsaved one has nothing to fetch -->
            <ChartOptions
              v-if="previewData && previewReady"
              :key="form.visulizationType"
              :data="previewData.series"
              :widget-type="form.visulizationType"
              :widget="form"
              :filters="filters"
              :vertical="previewVertical"
              :categories="previewData.categories || []"
              :y-categories="previewData.yCategories"
              :enable-export="false"
              :enable-data-labels="false"
              disable-data-point-click
              class="flex flex-1 flex-col self-stretch min-h-0 p-3"
            >
              <template #default="{ options }">
                <Chart v-if="options.series.length" :options="options" class="w-full h-full" />
              </template>
            </ChartOptions>
            <!-- the frame paints first, the chart a frame later, the form's pickers after
                 that: Highcharts and the form are each a noticeable chunk of main thread -->
            <ChartLoader v-else-if="previewData" :size="96" />
            <!-- a saved shortcut previews the same ten rows its tile shows -->
            <ShortcutView
              v-else-if="activeType === 'shortcut' && isEdit && initialPreview"
              :shortcut="initialPreview"
              :filters="filters"
              bare
              disabled
              :dashboard-can-manage="false"
            />
            <FlotoKpiSkeleton v-else-if="activeType === 'kpi' && previewLoading" />
            <!-- same read as the tile: the number, tinted by whichever threshold it crossed -->
            <template v-else-if="kpiPreview !== null">
              <!-- the pane is a whole board wide, so the tile's h1 reads tiny here;
                   `!` because dashboard.less sizes h1 under a heavier selector -->
              <h1
                class="mb-0 text-[64px]! leading-none! font-semibold text-regular"
                :style="kpiPreviewColor.style"
              >
                {{ kpiPreview }}
              </h1>
              <span v-if="kpiPreviewColor.tooltip" class="text-sm text-muted">
                {{ kpiPreviewColor.tooltip }}
              </span>
            </template>
            <!-- the note previews as it is typed: there is nothing to fetch for it -->
            <div
              v-else-if="activeType === 'free_text'"
              class="flex flex-1 self-stretch min-h-0 overflow-auto p-5 rounded-[10px] bg-white border border-[var(--border-color)] text-sm text-regular"
              :class="form.variant === 'header' ? 'items-center text-center' : 'items-start'"
            >
              <FreeTextContent :note="form" />
            </div>
            <!-- nothing to draw yet: say what will appear, and where to set it up -->
            <div
              v-else-if="activeType !== 'free_text' && !previewEmpty"
              class="flex flex-col items-center gap-3 text-center text-[var(--neutral-regular)]"
            >
              <!-- 10x on an 18px base = 180px square; the drawing is centred in it, so the
                   empty band above and below is pulled back in -->
              <MIcon
                :name="`empty-preview-${emptyArtKind}`"
                size="10x"
                class="-my-6 text-lg! text-[var(--neutral-regular)]!"
              />
              <span class="text-[length:var(--text-title)] font-semibold text-regular">
                {{ emptyPreview.title }}
              </span>
              <span class="max-w-70 text-sm text-muted">
                {{ emptyPreview.desc }}
              </span>
            </div>
            <template v-else>
              <MIcon :name="previewIcon" size="4x" class="text-muted" />
              <span class="text-[length:var(--text-title)] font-semibold text-regular">
                {{ form.name || activeTypeMeta.label }}
              </span>
              <span v-if="previewNote" class="text-xs text-muted">
                {{ previewNote }}
              </span>
            </template>
          </div>
        </div>

        <!-- capped: past ~600px the 6/6 form columns just stretch, so the extra width
             from a wider modal goes to the preview instead -->
        <div
          class="flex flex-col flex-none w-[32%] min-w-115 max-w-155 min-h-0 pl-4 border-l border-(--border-color)"
        >
          <FlotoScrollView suppress-x class="flex-1 min-h-0">
            <!-- the forms are heavy enough that mounting them synchronously stalls the
                 modal's own paint, which reads as "nothing happened" on the click -->
            <FlotoContentLoader :loading="!formReady" skeleton="form">
              <div
                v-if="readonly"
                class="flex items-start gap-2 mb-4 px-3 py-2.5 rounded-md bg-[var(--nav-hover-bg)] text-xs leading-snug text-regular"
              >
                <MIcon name="info-circle" size="sm" class="mt-0.5 shrink-0" />
                <span>{{ t('predefined_item_readonly_note', { type: titleTypeLabel }) }}</span>
              </div>
              <ShortcutForm
                v-if="activeType === 'shortcut'"
                :key="activeType"
                grouped
                :value="form"
                :reset-form="resetForm"
                :disabled="readonly"
              />
              <FreeTextForm
                v-else-if="activeType === 'free_text'"
                :key="activeType"
                :value="form"
                :reset-form="resetForm"
                :disabled="readonly"
              />
              <WidgetForm
                v-else
                :key="activeType"
                grouped
                :widget-type="activeType"
                :value="form"
                :reset-form="resetForm"
                :disabled="readonly"
                @preview="loadPreview"
              />
            </FlotoContentLoader>
          </FlotoScrollView>
        </div>
      </div>
    </FlotoForm>

    <template #footer>
      <MButton v-if="isEdit && !readonly" :loading="processing" @click="submitWith(false)">
        {{ t('update') }}
      </MButton>
      <template v-if="!isEdit">
        <MButton :loading="processing" @click="submitWith(true)">
          {{ t('create') }} &amp; {{ __t('add_to_dashboard') }}
        </MButton>
        <MButton :loading="processing" @click="submitWith(false)">
          {{ t('create') }}
        </MButton>
      </template>
      <MButton variant="default" :disabled="processing" @click="handleCancel">
        {{ t(readonly ? 'close' : 'cancel') }}
      </MButton>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { cloneDeep } from 'lodash-es'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useDashboardApi } from '../composables/useDashboardApi'
import Chart from '@/components/chart/chart.vue'
import ChartOptions from '@/components/chart/options/chart-options.vue'
import ChartLoader from './chart-loader.vue'
import buildChartSeries from '@/components/chart/chart-series-builder'
import { WidgetTypeConstants } from '@/components/chart/helper'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import { getChartTypeGroups, EMPTY_PREVIEW_KINDS } from '../helpers/widget-types'
import WidgetForm from './widget-form.vue'
import ShortcutForm from './shortcut-form.vue'
import ShortcutView from './view/shortcut-view.vue'
import FreeTextForm from './free-text-form.vue'
import FreeTextContent from './view/free-text-content.vue'
import Constants from '@/constants'

defineOptions({ name: 'WidgetCreateModal' })

const props = defineProps({
  open: { type: Boolean, default: false },
  // what the "Add New Widget" drawer picked: which tab, and for a chart which visualization
  defaultType: { type: String, default: 'widget' },
  defaultVisualization: { type: String, default: undefined },
  // an existing widget / kpi / shortcut turns the modal into its edit form
  item: { type: Object, default: undefined },
  // dashboard time filters, needed to preview a saved widget
  filters: { type: Object, default: () => ({}) },
  // what the tile already fetched — chart series for a widget, the number for a kpi — so
  // an edit opens on it instead of asking the server again
  initialPreview: { type: [Object, Number], default: undefined },
})

const emit = defineEmits(['update:open', 'created', 'saved'])

const { t, tc, __t, __tc } = useI18n()
const { availableModules } = useLicenseComputed()
const {
  createWidgetApi,
  createKpiApi,
  createShortcutApi,
  createFreeTextApi,
  updateWidgetApi,
  updateKpiApi,
  updateShortcutApi,
  updateFreeTextApi,
  getWidgetDraftPreviewApi,
  getWidgetPreviewApi,
  getKpiPreviewApi,
} = useDashboardApi()

// fixed frame: the modal must not resize as sections appear/disappear while configuring.
// no px cap — an even gutter on every side reads better than a centred 1440px box on a wide screen
const modalWidth = 'calc(100vw - 30px)'

const formRef = ref(null)
const formReady = ref(false)
const activeType = ref(props.defaultType)
const processing = ref(false)
const addToDashboard = ref(false)

const TYPES = computed(() => [
  { key: 'widget', label: __tc('widget'), icon: 'chart-column' },
  { key: 'kpi', label: __tc('kpi'), icon: 'hash' },
  { key: 'shortcut', label: tc('shortcut'), icon: 'table-2' },
  { key: 'free_text', label: t('free_text'), icon: 'text-align-start' },
])

const CHART_ICONS = {
  line: 'dashboard-line-chart',
  bar: 'dashboard-bar-chart',
  column: 'dashboard-column-chart',
  pie: 'dashboard-pie-chart',
  donut: 'dashboard-pie-chart',
  stackedcolumn: 'dashboard-column-chart',
  groupedbar: 'dashboard-bar-chart',
  multiline: 'dashboard-line-chart',
}

// a chart is named by its visualisation ("Line", "Pie"), the other tabs by the tab itself
const chartTypes = computed(() => getChartTypeGroups({ t, tc, __tc }).flatMap((g) => g.types))
const titleTypeLabel = computed(() =>
  activeType.value === 'widget'
    ? chartTypes.value.find((c) => c.key === form.value.visulizationType)?.text ||
      activeTypeMeta.value.label
    : activeTypeMeta.value.label
)
const activeTypeMeta = computed(
  () => TYPES.value.find((type) => type.key === activeType.value) || TYPES.value[0]
)

const previewIcon = computed(() =>
  activeType.value === 'widget'
    ? CHART_ICONS[form.value.visulizationType] || CHART_ICONS.line
    : activeTypeMeta.value.icon
)

const emptyArtKind = computed(() =>
  ['kpi', 'shortcut'].includes(activeType.value)
    ? activeType.value
    : EMPTY_PREVIEW_KINDS[form.value.visulizationType] || 'column'
)

const emptyPreview = computed(() => {
  const kind = emptyArtKind.value
  return {
    title:
      kind === 'shortcut'
        ? t('empty_preview_title_shortcut')
        : t('empty_preview_title', { noun: t(`empty_preview_noun_${kind}`) }),
    desc: t(`empty_preview_desc_${kind}`),
  }
})

const defaultModule = computed(() => {
  const modules = availableModules.value || []
  if (modules.indexOf(Constants.REQUEST) >= 0) return Constants.REQUEST
  if (modules.indexOf(Constants.PROJECT) >= 0) return Constants.PROJECT
  return Constants.ASSET
})

const buildDefaults = (type, visulizationType) => ({
  canEdit: true,
  canDelete: true,
  moduleName: defaultModule.value,
  qualifications: { groups: [], operators: [] },
  ...(type === 'widget'
    ? { topType: 'none', top: 0, visulizationType: visulizationType || 'line' }
    : {}),
  ...(type === 'kpi' ? { colorConfig: [] } : {}),
  ...(type === 'shortcut' ? { enableCustomQuery: true } : {}),
  ...(type === 'free_text' ? { content: '', variant: 'default' } : {}),
})

const isEdit = computed(() => Boolean(props.item?.id))

// a widget the viewer may not change still opens here — as its own read-only form
const readonly = computed(() => isEdit.value && props.item.canEdit === false)

const form = ref(buildDefaults(props.defaultType, props.defaultVisualization))

const resetForm = (item) => {
  form.value = { ...form.value, ...item }
}

const reset = () => {
  // a duplicate arrives without an id — still prefilled from its source, but saved as new
  if (props.item && (isEdit.value || activeType.value === props.item.type)) {
    form.value = cloneDeep(props.item)
    return
  }
  form.value = buildDefaults(
    activeType.value,
    activeType.value === props.defaultType ? props.defaultVisualization : undefined
  )
}

const switchType = (type) => {
  if (type === activeType.value) return
  activeType.value = type
  reset()
}

const previewData = ref(null)
const previewEmpty = ref(false)
const previewLoading = ref(false)
const previewReady = ref(false)
const previewVertical = computed(
  () => form.value.visulizationType === WidgetTypeConstants.VERTICAL_BAR
)

const previewNote = computed(() => (previewEmpty.value ? t('no_data_found') : undefined))

const kpiPreview = ref(null)
const kpiPreviewColor = computed(() => {
  const hit = (form.value.colorConfig || []).find((c) => kpiPreview.value > c.thresholdValue)
  return hit ? { style: { color: hit.color }, tooltip: hit.label } : { style: {} }
})

// Previews whatever is in the form right now, saved or not, so the chart answers
// "did I configure this right?" before anything is written. The server validates the
// draft, so an incomplete one comes back as the empty state rather than a chart.
// `saved` reads the stored widget by id instead — what the tile shows — for the first
// paint of an edit, before the form has been touched.
const loadPreview = ({ saved = false } = {}) => {
  previewData.value = null
  previewEmpty.value = false
  kpiPreview.value = null
  if (previewLoading.value) return
  if (activeType.value === 'kpi') {
    if (!form.value.id) return
    previewLoading.value = true
    getKpiPreviewApi(form.value.id, props.filters)
      .then(({ value }) => {
        kpiPreview.value = value
      })
      .catch(() => {
        previewEmpty.value = true
      })
      .finally(() => {
        previewLoading.value = false
      })
    return
  }
  if (activeType.value !== 'widget') return
  previewLoading.value = true
  const request =
    saved && form.value.id
      ? getWidgetPreviewApi(form.value.id, props.filters)
      : getWidgetDraftPreviewApi(form.value, props.filters)
  request
    .then(({ widget, data }) => {
      if (data.noData) {
        previewEmpty.value = true
        return
      }
      previewData.value = buildChartSeries(data, widget.visulizationType, {
        widgetId: widget.id,
      })
    })
    .catch(() => {
      previewData.value = null
      previewEmpty.value = true
    })
    .finally(() => {
      previewLoading.value = false
    })
}

// "Next frame", so the previous frame paints before the next chunk of work; the timeout is
// for a hidden tab, where rAF never fires and the form would otherwise stay a skeleton.
const afterPaint = (fn) => {
  let done = false
  const once = () => {
    if (done) return
    done = true
    fn()
  }
  requestAnimationFrame(once)
  setTimeout(once, 100)
}

// Reopening must not resurrect the previous draft. `immediate` because a caller that
// mounts this modal with v-if hands it `open: true` from the first render — without it
// nothing initialises: the form stays a skeleton and the preview never fetches.
watch(
  () => props.open,
  (open) => {
    if (!open) {
      formReady.value = false
      previewReady.value = false
      previewData.value = null
      previewEmpty.value = false
      previewLoading.value = false
      kpiPreview.value = null
      return
    }
    activeType.value = props.item?.type || props.defaultType
    reset()
    // a blank create form has nothing the server could chart yet; there the Preview
    // button is the trigger, once the user has configured something
    if (isEdit.value) {
      if (props.initialPreview == null) loadPreview({ saved: true })
      else if (activeType.value === 'kpi') kpiPreview.value = props.initialPreview
      else if (activeType.value === 'widget') previewData.value = props.initialPreview
    }
    // let the modal frame paint before the form's own setup work runs
    afterPaint(() => {
      previewReady.value = true
      afterPaint(() => {
        formReady.value = true
      })
    })
  },
  { immediate: true }
)

const saveApi = (type) => {
  if (isEdit.value) {
    if (type === 'kpi') return updateKpiApi
    if (type === 'shortcut') return updateShortcutApi
    if (type === 'free_text') return updateFreeTextApi
    return updateWidgetApi
  }
  if (type === 'kpi') return createKpiApi
  if (type === 'shortcut') return createShortcutApi
  if (type === 'free_text') return createFreeTextApi
  return createWidgetApi
}

const submitWith = (add) => {
  addToDashboard.value = add
  formRef.value?.submit()
}

const handleSubmit = () => {
  processing.value = true
  const type = activeType.value
  const editing = isEdit.value
  return saveApi(type)(form.value)
    .then((item) => {
      emit(editing ? 'saved' : 'created', {
        type,
        item,
        addToDashboard: addToDashboard.value,
      })
      emit('update:open', false)
    })
    .finally(() => {
      processing.value = false
    })
}

const handleCancel = () => emit('update:open', false)
</script>

<!-- the overlay is teleported, so ant's own modal elements never carry the scoped attribute -->
<style lang="less">
.widget-create-modal .ant-modal {
  max-width: none;
  padding-bottom: 0;
  // ant's 0.2s zoom-in is the largest single wait between click and content
  animation-duration: 0.08s !important;
}

.widget-create-modal .ant-modal-content {
  background: var(--page-background-color);
}
</style>
