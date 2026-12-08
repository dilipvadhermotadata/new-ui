<template>
  <div class="flex flex-1 flex-col min-h-0">
    <div class="flex gap-3 items-center justify-between pt-3 px-0.5 pb-3.5">
      <CustomTabs v-model="activeType" :tabs="chips" bare />

      <!-- bottomRight + a fixed width: the popup is fit-content, so on the drawer's right edge
           it opened squeezed and then grew as its list measured in -->
      <FlotoModuleSelector
        v-model="currentModule"
        show-all-option
        as-dropdown
        popover-placement="bottomRight"
        :overlay-style="{ width: '240px' }"
        :available-modules="dashboardContext.availableModules"
      >
        <template #trigger="{ selectedItem, toggle }">
          <MButton
            id="widget-library-module"
            variant="neutral-lighter"
            class="!flex items-center"
            :shadow="false"
            @click="toggle"
          >
            {{ selectedItem?.text || __t('all_modules') }}
            <MIcon name="chevron-down" size="md" />
          </MButton>
        </template>
      </FlotoModuleSelector>
    </div>

    <FlotoScrollView class="flex-1 min-h-0">
      <FlotoContentLoader :loading="loading" skeleton="card-list">
        <FlotoNoData v-if="!groups.length" />
        <div v-for="group in groups" :key="group.key">
          <div
            v-for="item in group.items"
            :key="item.key"
            class="group flex gap-3 items-center px-3 py-2.5 mb-4 rounded-md border border-line"
          >
            <span
              class="flex flex-none items-center justify-center size-10 rounded-sm bg-(--detail-tag-neutral-bg)"
            >
              <MIcon :name="getDashletIcon(item)" size="3x" />
            </span>
            <div class="flex-1 min-w-0">
              <div class="flex gap-2 items-center min-w-0">
                <span
                  class="overflow-hidden text-ellipsis whitespace-nowrap text-body font-semibold text-regular"
                >
                  {{ item.name }}
                </span>
                <!-- page text, not --neutral-dark: that stays dark in the dark theme; the pill tints
                     its background 12% from the same colour -->
                <DetailTagPill
                  v-if="item.moduleName"
                  class="flex-none"
                  size="sm"
                  color="var(--page-text-color)"
                  :label="t(item.moduleName)"
                />
              </div>
              <div
                v-if="item.description"
                class="overflow-hidden text-ellipsis whitespace-nowrap text-sm text-muted"
              >
                {{ item.description }}
              </div>
            </div>
            <!-- hover actions collapse to zero width rather than hide: the tick holds the end, and
                 slides left as they grow open beside it (display can't animate, max-width can) -->
            <span class="flex flex-none items-center">
              <MTooltip v-if="isOnDashboard(item)">
                <template #trigger>
                  <span
                    class="flex flex-none items-center justify-center size-7 rounded bg-(--detail-tag-success-bg)"
                    :aria-label="__t('on_dashboard')"
                  >
                    <MIcon name="check" size="sm" class="text-secondary-green" />
                  </span>
                </template>
                {{ __t('on_dashboard') }}
              </MTooltip>
              <span
                class="flex gap-1.5 items-center max-w-0 overflow-hidden opacity-[0] transition-[max-width,padding,opacity] duration-200 ease-out group-hover:max-w-40 group-hover:pl-1.5 group-hover:opacity-100 group-focus-within:max-w-40 group-focus-within:pl-1.5 group-focus-within:opacity-100"
              >
                <MTooltip v-for="action in rowActions(item)" :key="action.key">
                  <template #trigger>
                    <MButton
                      variant="outline"
                      shape="circle"
                      :aria-label="action.label"
                      @click="action.run"
                    >
                      <MIcon :name="action.icon" />
                    </MButton>
                  </template>
                  {{ action.label }}
                </MTooltip>
                <!-- own button: the icon-only default is a white `default` button beside grey chips -->
                <FlotoDeleteBtn
                  v-if="item.canDelete"
                  :message="
                    archived
                      ? t('confirm_delete_permanently_item', { item: typeLabels[item.type] })
                      : t('confirm_archive_item', { item: typeLabels[item.type] })
                  "
                  @confirm="remove(item)"
                >
                  <MTooltip>
                    <template #trigger>
                      <MButton
                        variant="neutral-lighter"
                        :shadow="false"
                        :rounded="false"
                        shape="circle"
                        :aria-label="removeLabel"
                      >
                        <MIcon
                          :name="archived ? 'trash-alt' : 'archive'"
                          class="text-secondary-red"
                        />
                      </MButton>
                    </template>
                    {{ removeLabel }}
                  </MTooltip>
                </FlotoDeleteBtn>
              </span>
            </span>
          </div>
        </div>
        <div v-if="hasMore" class="flex justify-center pt-3 pb-1">
          <MButton
            id="widget-library-load-more"
            variant="default"
            :loading="loadingMore"
            @click="loadMore"
          >
            {{ t('load_more') }}
          </MButton>
        </div>
      </FlotoContentLoader>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { ref, computed, inject, watch, onBeforeUnmount } from 'vue'
import { debounce } from 'lodash-es'
import { useI18n } from '@/composables/useI18n'
import DetailTagPill from '@/components/detail-card/detail-tag-pill.vue'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import { useDashboardApi } from '../composables/useDashboardApi'
import { getDashletIcon } from '../helpers/widget-types'

defineOptions({ name: 'WidgetLibrary' })

const props = defineProps({
  // `type:id` of every dashlet already placed on the board
  placedKeys: { type: Array, default: () => [] },
  // the drawer owns both — its search box spans every tab, and the tab itself is the scope
  search: { type: String, default: '' },
  privacy: { type: String, default: 'all' },
})

const emit = defineEmits(['add', 'edit', 'duplicate'])

const { t, tc, __t, __tc } = useI18n()
const dashboardContext = inject('dashboardContext')
const {
  getWidgetsApi,
  getKpisApi,
  getShortcutsApi,
  deleteWidgetApi,
  deleteKpiApi,
  deleteShortcutApi,
  restoreWidgetsApi,
  restoreKpisApi,
  restoreShortcutsApi,
} = useDashboardApi()

const PAGE_SIZE = 50

const TYPES = ['widget', 'kpi', 'shortcut']

const currentModule = ref('all')
const activeType = ref('widget')
const items = ref([])
const loading = ref(true)
const loadingMore = ref(false)
// each list pages on its own cursor, so a chip switch never has to refetch
const offsets = ref({})
const totals = ref({})

let requestToken = 0

const typeLabels = computed(() => ({
  widget: __tc('widget'),
  kpi: __tc('kpi'),
  shortcut: tc('shortcut'),
}))

const groupLabels = computed(() => ({
  widget: __tc('widget', 2),
  kpi: __tc('kpi', 2),
  shortcut: tc('shortcut', 2),
}))

// a tab not opened yet has no total, so it shows no badge rather than a false 0
const chips = computed(() =>
  TYPES.map((key) => ({ key, label: groupLabels.value[key], count: totals.value[key] }))
)

const groups = computed(() => {
  const key = activeType.value
  const groupItems = items.value.filter((item) => item.type === key)
  return groupItems.length
    ? [{ key, label: groupLabels.value[key], total: totals.value[key] || 0, items: groupItems }]
    : []
})

const hasMore = computed(
  () => (offsets.value[activeType.value] || 0) < (totals.value[activeType.value] || 0)
)

// a Set, not indexOf: every row asks twice per render, against a board of any size
const placed = computed(() => new Set(props.placedKeys))
const isOnDashboard = (item) => placed.value.has(item.key)

const add = (item) => emit('add', item)

// archived items have left the library: they can only come back or go for good
const archived = computed(() => props.privacy === 'archived')
const removeLabel = computed(() => (archived.value ? t('delete_permanently') : t('archive')))

const restoreApi = { widget: restoreWidgetsApi, kpi: restoreKpisApi, shortcut: restoreShortcutsApi }

const restore = (item) =>
  restoreApi[item.type]([item.id]).then(({ successIds }) => {
    if (successIds.map(String).includes(String(item.id))) dropRow(item)
  })

const rowActions = (item) =>
  archived.value
    ? [{ key: 'restore', icon: 'archive-restore', label: t('restore'), run: () => restore(item) }]
    : [
        !isOnDashboard(item) && {
          key: 'add',
          icon: 'plus',
          label: __t('add_to_dashboard'),
          run: () => add(item),
        },
        {
          key: 'duplicate',
          icon: 'copy',
          label: t('duplicate'),
          run: () => emit('duplicate', item),
        },
        item.canEdit !== false && {
          key: 'edit',
          icon: 'pencil',
          label: t('edit'),
          run: () => emit('edit', item),
        },
      ].filter(Boolean)

const deleteApi = { widget: deleteWidgetApi, kpi: deleteKpiApi, shortcut: deleteShortcutApi }

// the row has left this list on the server too, so its list shifts back by one
const dropRow = (item) => {
  items.value = items.value.filter((i) => i.key !== item.key)
  offsets.value = {
    ...offsets.value,
    [item.type]: Math.max((offsets.value[item.type] || 0) - 1, 0),
  }
  totals.value = { ...totals.value, [item.type]: Math.max((totals.value[item.type] || 0) - 1, 0) }
}

const remove = (item) =>
  deleteApi[item.type]({ id: item.id }, { permanent: archived.value }).then(() => dropRow(item))

const listApi = { widget: getWidgetsApi, kpi: getKpisApi, shortcut: getShortcutsApi }

const fetchPage = (type, reset) => {
  const token = ++requestToken
  const filterFactor = {
    name: props.search || undefined,
    moduleName: currentModule.value !== 'all' ? currentModule.value : undefined,
    privacyFilter: props.privacy !== 'all' ? props.privacy : undefined,
  }
  if (reset) loading.value = true
  else loadingMore.value = true

  const offset = reset ? 0 : offsets.value[type] || 0
  return listApi[type](filterFactor, PAGE_SIZE, offset)
    .then((result) => {
      if (token !== requestToken) return
      const page = result.items.map((item) => ({ ...item, type, key: `${type}:${item.id}` }))
      const kept = reset ? items.value.filter((item) => item.type !== type) : items.value
      offsets.value = { ...offsets.value, [type]: offset + result.items.length }
      totals.value = { ...totals.value, [type]: result.total }
      items.value = [...kept, ...page]
    })
    .finally(() => {
      if (token !== requestToken) return
      loading.value = false
      loadingMore.value = false
    })
}

// only the open tab is fetched; a filter change drops every cached list, since none match it now
const load = () => {
  offsets.value = {}
  totals.value = {}
  items.value = []
  return fetchPage(activeType.value, true)
}

const loadMore = () => fetchPage(activeType.value, false)

const debouncedLoad = debounce(load, 350)

watch(() => props.search, debouncedLoad)
watch([currentModule, () => props.privacy], load)
watch(activeType, (type) => {
  if (!(type in totals.value)) fetchPage(type, true)
})

onBeforeUnmount(() => debouncedLoad.cancel())

load()
</script>
