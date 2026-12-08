<template>
  <DashboardTile
    ref="tileRef"
    :tile-id="dashlet.i"
    :class="{ 'error-loading': error }"
    :title="kpi.name"
    :description="kpi.description"
    :draggable="!disabled"
    :error="error"
    :remove-message="__t('remove_from_dashboard', { item: __tc('kpi') })"
    :can-edit="kpiCanEdit"
    :show-edit="shouldShowViewIcon"
    :can-remove="!disabled && dashboardCanManage"
    :can-duplicate="!disabled && dashboardCanManage"
    @refresh="getData"
    @edit="showKpiForm"
    @duplicate="$emit('duplicate')"
    @remove="$emit('remove')"
  >
    <template #default="{ fullscreen }">
      <!-- Outside the band the tile paints nothing: a shimmer skeleton animates its
         background on every frame, and a board full of them repaints continuously
         while the visible tiles are trying to load. -->
      <div v-if="!hasBeenVisible" class="flex-1" aria-hidden="true" />
      <ChartLoader v-else-if="loading" />
      <FlotoAnchorLink
        v-else
        class="flex flex-1 flex-col gap-0.5 items-center justify-center min-h-0"
        :aria-label="kpi.name"
        @click="handleViewKpiWidget"
      >
        <!-- `!` because dashboard.less sizes h1 under a heavier selector -->
        <h1
          class="mb-0 font-semibold text-regular"
          :class="{ 'text-[64px]! leading-none!': fullscreen }"
          :style="kpiAppliedColor.style"
        >
          {{ kpiValue }}
        </h1>
        <span
          v-if="kpiAppliedColor.tooltip"
          class="max-w-full text-ellipsis text-sm leading-[14px] text-muted"
          :title="kpiAppliedColor.tooltip"
        >
          {{ kpiAppliedColor.tooltip }}
        </span>
      </FlotoAnchorLink>
    </template>
  </DashboardTile>
</template>

<script setup>
import { ref, shallowRef, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRouter, useRoute } from 'vue-router'
import { cloneDeep } from 'lodash-es'
import { isCxoTechnician } from '@/utils/auth'
import { useLazyVisibility } from '@/composables/useLazyVisibility'
import { useDashboardApi } from '../../composables/useDashboardApi'
import DashboardTile from '../dashboard-tile.vue'
import ChartLoader from '../chart-loader.vue'

defineOptions({ name: 'KpiView' })

const props = defineProps({
  dashlet: { type: Object, required: true },
  filters: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  dashboardCanManage: { type: Boolean, default: true },
  value: { type: [Number, String], default: undefined },
  showRefresh: { type: Boolean, default: true },
})

const emit = defineEmits(['remove', 'duplicate', 'edit'])

const router = useRouter()
const route = useRoute()
const { t, tc, __t, __tc } = useI18n()
const { getKpiPreviewApi } = useDashboardApi()

const tileRef = ref(null)
const rootEl = computed(() => tileRef.value?.$el)
const { hasBeenVisible } = useLazyVisibility(rootEl)

const loading = ref(true)
const error = ref(null)
const kpiValue = ref(props.value || 0)
const kpi = shallowRef({})

const kpiCanEdit = computed(() => kpi.value.canEdit && props.dashboardCanManage)

const shouldShowViewIcon = computed(() => {
  if (props.disabled) return false
  if (error.value && error.value.response && error.value.response.status === 403) {
    return false
  }
  return true
})

const kpiAppliedColor = computed(() => {
  if (kpi.value.colorConfig && kpi.value.colorConfig.length) {
    const kpiValueConst = kpiValue.value
    const item = kpi.value.colorConfig.find((config) => kpiValueConst > config.thresholdValue)
    if (item) {
      return {
        style: { color: item.color },
        tooltip: item.label,
      }
    }
  }
  return {
    style: {},
  }
})

const getData = () => {
  if (props.value !== undefined) {
    kpiValue.value = props.value
    kpi.value = { name: props.dashlet?.name || '' }
    loading.value = false
    return Promise.resolve()
  }
  loading.value = true
  kpiValue.value = 0
  error.value = null
  return getKpiPreviewApi(props.dashlet.id, props.filters)
    .then((data) => {
      kpiValue.value = data.value
      kpi.value = data.kpi
      error.value = null
    })
    .catch((e) => {
      error.value = e
    })
    .finally(() => {
      loading.value = false
    })
}

const handleViewKpiWidget = () => {
  if (isCxoTechnician()) {
    return
  }
  // if qualification null then stop redirection
  if (!kpi.value.serverQualifications) {
    return
  }
  localStorage.setItem('data-point-qualification', JSON.stringify(kpi.value.serverQualifications))
  router.push({
    name: 'dashboard.view-kpi-widget',
    params: { ...route.params, type: 'kpi', id: kpi.value.id },
  })
}

// see widget-view: the board's single editor opens on this, with the value already shown
const showKpiForm = () => {
  emit('edit', {
    item: { ...cloneDeep(kpi.value), type: 'kpi', canEdit: kpiCanEdit.value },
    preview: kpiValue.value,
  })
}

watch(
  () => props.filters,
  () => {
    if (hasBeenVisible.value) getData()
  },
  { deep: true }
)

watch(
  hasBeenVisible,
  (visible) => {
    if (visible) getData()
  },
  { immediate: true }
)
</script>
