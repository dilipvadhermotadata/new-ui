<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <DashboardView
      v-if="!loading"
      v-bind="$attrs"
      :key="layoutRefreshCont"
      :title="route.params.clone ? dashboard.name : `${t('edit_name', { name: dashboard.name })}`"
      :back-link="{ name: 'dashboard', params: route.params }"
      :dashboard="dashboard"
      :disabled="Boolean(dashboard.layoutLock)"
      :out-of-sync-widgets="updatedItemsMap"
      :show-managed-dashboard="showManagedDashboard"
      show-custom-dashboard
      :managed-dashboard-data="managedDashboard"
      @layout-updated="handleLayoutUpdated"
      @filter-changed="handleFiltersChanged"
      @dashboard-updated="handleDashoardUpdated"
      @add-widget="openPicker"
      @create-group="createGroup()"
      @edit="handleEditTile"
    >
      <template #actions>
        <WidgetSelectionContainer
          ref="pickerRef"
          class="flex ml-2"
          :selected-shortcut-dashlet-ids="selectedShortcutDashletIds"
          :selected-kpi-dashlet-ids="selectedKpiDashletIds"
          :selected-widget-dashlet-ids="selectedWidgetDashletIds"
          @add-dashlets="addDashlets"
          @updated-items="updatedItemsMap = $event"
          @create-free-text="openFreeTextModal"
        />
      </template>
    </DashboardView>
    <WidgetCreateModal
      v-if="!loading"
      v-model:open="showWidgetModal"
      :default-type="createType"
      :item="editItem"
      :initial-preview="editPreview"
      @created="handleFreeTextCreated"
      @saved="handleWidgetSaved"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { maxBy, chunk, pick } from 'lodash-es'
import { generateId } from '@/utils/id'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { useDashboardApi } from '../composables/useDashboardApi'
import WidgetSelectionContainer from '../components/widget-selection-container.vue'
import WidgetCreateModal from '../components/widget-create-modal.vue'
import DashboardView from '../components/view/dashboard-view.vue'
import {
  sectionsPayload,
  cancelScheduledGroupsSave,
  useDashboardGroups,
} from '../composables/useDashboardGroups'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { fetchPreferences } = usePreferenceMethods()

const {
  getDashboardApi,
  updateDashboardDashlets,
  updateDashboardApi,
  updateDashboardPreferenceApi,
  updateManagedDashboardDashletsApi,
} = useDashboardApi()

const showManagedDashboard = route.query.showManagedDashboard
  ? route.query.showManagedDashboard
  : false

const dashboard = ref({})
const loading = ref(true)
const updatedItemsMap = ref({})
const timer = ref(null)
const managedDashboard = ref({})
const layoutRefreshCont = ref(1)
const pickerRef = ref(null)
const showWidgetModal = ref(false)
const createType = ref('free_text')
const editItem = ref(undefined)
const editPreview = ref(undefined)
const freeTextGroupId = ref(null)
const { addTiles, createGroup } = useDashboardGroups(() => dashboard.value.id)

const selectedShortcutDashletIds = computed(() => {
  return (dashboard.value.dashlets || []).filter((d) => d.type === 'shortcut').map((d) => +d.id)
})

const selectedKpiDashletIds = computed(() => {
  return (dashboard.value.dashlets || []).filter((d) => d.type === 'kpi').map((d) => +d.id)
})

const selectedWidgetDashletIds = computed(() => {
  return (dashboard.value.dashlets || []).filter((d) => d.type === 'widget').map((d) => +d.id)
})

const getDashboard = (id) => {
  if (!id) {
    router.push({ name: 'dashboard' })
    return
  }
  getDashboardApi(id)
    .then((data) => {
      dashboard.value = data
      managedDashboard.value = data
      loading.value = false
    })
    .catch(() => {
      router.push({ name: 'dashboard' })
    })
}

const handleLayoutUpdated = (layout) => {
  // Update dashboard layout and call API (matching Vue 2 behavior)
  if (showManagedDashboard) {
    dashboard.value = { ...dashboard.value, dashlets: layout }
    updateManagedDashboardDashletsApi(dashboard.value)
      .then((data) => {
        dashboard.value = {
          ...dashboard.value,
          dashlets: data.dashlets,
        }
        layoutRefreshCont.value++
      })
      .catch((e) => {
        dashboard.value = {
          ...dashboard.value,
        }
      })
  } else {
    const id = dashboard.value.id
    cancelScheduledGroupsSave(id)
    const { dashlets, sections } = sectionsPayload(id, layout)
    updateDashboardDashlets(id, dashlets, id, sections)
      .then((data) => {
        if (data.id !== dashboard.value.id) {
          return router.push({
            name: 'dashboard.edit',
            params: {
              id: data.id,
            },
          })
        }
        // Bug B2: the remount re-seeded groups from old sections, undoing groups made on this page
        dashboard.value = {
          ...dashboard.value,
          dashlets: data.dashlets,
          sections: sections ?? dashboard.value.sections,
        }
        layoutRefreshCont.value++
      })
      .catch(() => {
        // Bug M2: the refused change stayed on screen and was resent on every later save
        getDashboard(route.params.id)
      })
  }
}

// A header note is one line of text, so it takes a KPI-sized slot like a KPI does.
const isCompactTile = (type, item) =>
  type === 'kpi' || (type === 'free_text' && item.variant === 'header')

const openPicker = (groupId) => pickerRef.value.openPicker(groupId)

const openFreeTextModal = ({ groupId }) => {
  freeTextGroupId.value = groupId
  editItem.value = undefined
  editPreview.value = undefined
  createType.value = 'free_text'
  showWidgetModal.value = true
}

const handleEditTile = ({ item, preview }) => {
  editItem.value = item
  editPreview.value = preview
  createType.value = item.type
  showWidgetModal.value = true
}

// a note's text lives on the dashlet, so it is written back into the board's layout
const handleWidgetSaved = ({ type, item }) => {
  if (type !== 'free_text') return getDashboard(route.params.id)
  const dashlets = dashboard.value.dashlets.map((d) =>
    d.type === 'free_text' && d.id === item.id
      ? { ...d, content: item.content, variant: item.variant, name: item.name }
      : d
  )
  dashboard.value = { ...dashboard.value, dashlets }
  handleLayoutUpdated(dashlets)
}

const handleFreeTextCreated = ({ item, addToDashboard }) => {
  if (!addToDashboard || !item?.id) return
  addDashlets({ type: 'free_text', items: [item], groupId: freeTextGroupId.value })
}

const addDashlets = ({ type, items, groupId = null }) => {
  const maxItemWithY = maxBy(dashboard.value.dashlets, (x) => x.y)
  let currentY = maxItemWithY ? maxItemWithY.y + 1 : 0
  const dashletItems = []
  chunk(items, type === 'kpi' ? 4 : 2).forEach((chunkItems, index) => {
    chunkItems.forEach((i, internalIndex) => {
      const compact = isCompactTile(type, i)
      dashletItems.push({
        id: i.id,
        h: compact ? 1 : 3,
        w: compact ? 1 : 3,
        x: compact ? internalIndex : internalIndex % 3 === 0 ? 0 : 3,
        y: currentY + index,
        i: generateId(),
        type,
        ...(type === 'shortcut'
          ? {
              shortCutType: i.shortCutType,
            }
          : {}),
        ...(type === 'free_text'
          ? {
              content: i.content,
              variant: i.variant,
              name: i.name,
            }
          : {}),
      })
    })
    currentY += 1
  })
  // before the layout save, so the saved sections already hold the new tiles
  if (groupId)
    addTiles(
      groupId,
      dashletItems.map((d) => d.i)
    )
  handleLayoutUpdated([...dashboard.value.dashlets, ...dashletItems])
}

const handleFiltersChanged = ($event) => {
  updateDashboardApi({ ...dashboard.value, ...$event, id: dashboard.value.id }).then((data) => {
    if (dashboard.value.id !== data.id) {
      getDashboard(data.id)
    } else {
      dashboard.value = data
      managedDashboard.value = data
    }
  })

  if ($event.autorefreshMin === 0) {
    clearInterval(timer.value)
  } else {
    setTimer($event.autorefreshMin)
  }
}

const handleDashoardUpdated = (data) => {
  if (dashboard.value.id !== data.id) {
    getDashboard(data.id)
  } else {
    dashboard.value = data
    managedDashboard.value = data
  }
}

const setTimer = (minutes) => {
  // Replace, never stack: without this an interval-change leaks the previous timer, which
  // keeps firing forever since onBeforeUnmount only clears the newest one.
  clearInterval(timer.value)
  const interval = (minutes || dashboard.value.autorefreshMin) * 60 * 1000

  timer.value = setInterval(() => {
    getDashboard(route.params.id)

    updateDashboardPreferenceApi(dashboard.value.id, {
      ...pick(dashboard.value, ['autorefreshMin', 'endDate', 'startDate', 'timeType']),
    }).then(() => fetchPreferences())
  }, interval)
}

onMounted(() => {
  getDashboard(route.params.id)
})

onBeforeUnmount(() => {
  clearInterval(timer.value)
})
</script>
