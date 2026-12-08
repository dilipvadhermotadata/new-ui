<template>
  <aside class="db-listing flex flex-col flex-none w-75 h-full bg-page border-r border-line">
    <div class="flex items-center gap-2 pt-3 px-3 pb-2">
      <MTooltip v-if="showCollapse">
        <template #trigger>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            class="db-listing__collapse"
            :aria-label="t('collapse')"
            @click="$emit('collapse')"
          >
            <MIcon name="panel-left-close" size="sm" />
          </MButton>
        </template>
        {{ t('collapse') }}
      </MTooltip>
      <span class="mr-auto text-[length:var(--text-title)] font-semibold text-regular">
        {{ tc('dashboard', 2) }}
      </span>
      <MTooltip v-if="canManage" placement="right">
        <template #trigger>
          <MButton shape="circle" :aria-label="__t('create_dashboard')" @click="openForm('create')">
            <MIcon name="plus" size="xl" />
          </MButton>
        </template>
        {{ __t('create_dashboard') }}
      </MTooltip>
    </div>

    <!-- one drawer for both: editing a board is the same form as creating one -->
    <CreateDashboardDrawer
      v-model:open="showFormDrawer"
      :mode="formMode"
      :default-data="editingDashboard"
      :cxo-users="cxoUsers"
      @saved="handleSaved"
    />

    <div class="mx-3 mb-2">
      <MInput
        v-model="query"
        class="db-listing__search"
        :placeholder="`${t('search_entity', { entity: tc('dashboard', 2) })}...`"
        allow-clear
      >
        <template #prefix>
          <MIcon name="search" size="xl" class="text-muted" />
        </template>
      </MInput>
    </div>

    <MTab v-model:activeKey="tab" class="db-listing__tabs detail-v2-tab-bar mb-2">
      <MTabPane v-for="tabOption in tabs" :key="tabOption.key" :tab="tabOption.label" />
    </MTab>

    <!-- mt-2: the tab bar's own mb-2 doesn't take effect, so the gap under it lives here -->
    <div v-if="defaultDashboard" class="mx-2 mt-2 mb-1.5 pb-1.5 border-b border-line">
      <DashboardRow
        :dashboard="defaultDashboard"
        is-default
        show-as-pinned
        :active="defaultDashboard.id === modelValue"
        :can-manage="canManage"
        :is-favourite="favouriteIdSet.has(defaultDashboard.id)"
        @select="handleSelect"
        @action="handleAction"
        @favourite="toggleFavourite"
      />
    </div>

    <FlotoNavList
      :groups="groups"
      item-key="navKey"
      :aria-label="tc('dashboard', 2)"
      :empty-message="tc('no_dashboard_found')"
    >
      <template #row="{ item }">
        <DashboardRow
          :dashboard="item"
          :is-default="item.id === defaultDashboardId"
          :active="item.id === modelValue"
          :can-manage="canManage"
          :is-favourite="favouriteIdSet.has(item.id)"
          @select="handleSelect"
          @action="handleAction"
          @favourite="toggleFavourite"
        />
      </template>
    </FlotoNavList>

    <div class="p-2.5 border-t border-line">
      <FlotoLink
        :to="manageRoute"
        class="flex w-full h-8.5 items-center gap-2 rounded px-2 text-base text-(--page-text-color)! hover:bg-[var(--neutral-lightest)]!"
      >
        <!-- styled as a list row; `!` on colour and hover fill because antd's unlayered `a` reset outranks Tailwind's layer -->
        <MIcon name="rows-3" size="md" class="flex-none text-(--neutral-regular)!" />
        <span class="text-[length:var(--text-sm)]">{{ t('manage_dashboard') }}</span>
        <MIcon name="chevron-right" size="md" class="ml-auto flex-none text-(--neutral-regular)!" />
      </FlotoLink>
    </div>
  </aside>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useDashboardFavourites } from '../composables/useDashboardFavourites'
import { useDashboardApi } from '../composables/useDashboardApi'
import { useDefaultDashboard } from '../composables/useDefaultDashboard'
import { useDashboardCategories } from '../composables/useDashboardCategories'
import CreateDashboardDrawer from '../views/create-dashboard-drawer.vue'
import DashboardRow from './dashboard-listing-row.vue'

defineOptions({ name: 'DashboardListingSidebar' })

const props = defineProps({
  dashboards: { type: Array, default: () => [] },
  modelValue: { type: [String, Number], default: undefined },
  canManage: { type: Boolean, default: false },
  cxoUsers: { type: Array, default: () => [] },
  showCollapse: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'refresh', 'collapse', 'created'])

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { dashboardPreferenceForUser } = usePreferenceComputed()
const { defaultDashboardId, setDefaultDashboard } = useDefaultDashboard(() => props.dashboards)
const { categoryName, load: loadCategories } = useDashboardCategories()
loadCategories()
const { cloneDashboardApi, dashboardRemoveSearchApi } = useDashboardApi()

const showFormDrawer = ref(false)
const formMode = ref('create')
const editingDashboard = ref({})
const query = ref('')
const tab = ref('all')

const { favouriteIdSet, toggleFavourite } = useDashboardFavourites()

const manageRoute = computed(() => getModuleRoute('dashboard', 'managedashboard'))

const tabs = computed(() => [
  { key: 'all', label: t('all') },
  { key: 'mine', label: t('created_by_me') },
  { key: 'shared', label: t('shared_with_me') },
  { key: 'predefined', label: t('predefined') },
])

/**
 * TODO(api): the list endpoint returns no ownership flag, so "created by me" is derived
 * from full edit rights (`updatebleOob && deleteableOob`) — an out-of-box dashboard is
 * never both. Replace with the real owner field when the backend exposes it.
 */
const isPredefined = (d) => d.deleteableOob === false
const isMine = (d) => d.deleteableOob !== false && d.updatebleOob !== false
const kindOf = (d) => (isPredefined(d) ? 'predefined' : isMine(d) ? 'mine' : 'shared')

const visible = computed(() => {
  let list = (props.dashboards || []).filter((d) => !d.disabled)
  if (tab.value !== 'all') list = list.filter((d) => kindOf(d) === tab.value)
  const q = query.value.trim().toLowerCase()
  if (q) list = list.filter((d) => (d.name || '').toLowerCase().includes(q))
  return list
})

const defaultDashboard = computed(
  () => visible.value.find((d) => d.id === defaultDashboardId.value) || null
)

const RECENT_LIMIT = 5

// the board row carries the user's last visit; the user preference copy covers a list
// payload that leaves it out
const lastViewedById = computed(
  () =>
    new Map(
      [dashboardPreferenceForUser.value]
        .flat()
        .filter((p) => p?.lastViewedTime)
        .map((p) => [p.dashboardId, p.lastViewedTime])
    )
)
const lastViewedOf = (d) => d.lastViewedTime || lastViewedById.value.get(d.id) || 0

// Dashboards have no module field, so beyond favourites and recent ones they group by the
// user-assigned category.
const groups = computed(() => {
  // a favourite also stays in its category, so the menu key has to be unique per group
  const toGroup = (key, name, list) => ({
    key,
    name,
    items: list.map((d) => ({ ...d, navKey: `${key}:${d.id}` })),
  })

  const favourites = visible.value.filter((d) => favouriteIdSet.value.has(d.id))
  const recent = visible.value
    .filter(lastViewedOf)
    .sort((a, b) => lastViewedOf(b) - lastViewedOf(a))
    .slice(0, RECENT_LIMIT)
  const byCategory = {}
  const uncategorised = []
  visible.value.forEach((d) => {
    const category = categoryName(d.categoryId)
    if (category) (byCategory[category] ||= []).push(d)
    else uncategorised.push(d)
  })

  return [
    favourites.length && toGroup('favourite', t('my_favourite'), favourites),
    recent.length && toGroup('recent', t('recently_used'), recent),
    ...Object.keys(byCategory)
      .sort((a, b) => a.localeCompare(b))
      .map((category) => toGroup(`category:${category}`, category, byCategory[category])),
    uncategorised.length && toGroup('other', t('other'), uncategorised),
  ].filter(Boolean)
})

const handleSelect = (dashboard) => emit('update:modelValue', dashboard.id)

const openForm = (mode, dashboard = {}) => {
  formMode.value = mode
  editingDashboard.value = dashboard
  showFormDrawer.value = true
}

// land on the board that was just saved, so the drawer's result is immediately visible
const handleSaved = (dashboard) => {
  if (formMode.value === 'create' && dashboard?.id) emit('created', dashboard.id)
  // select first: the refresh re-resolves the selection and would otherwise restore the old board
  if (dashboard?.id) emit('update:modelValue', dashboard.id)
  emit('refresh')
}

const markAsDefault = (dashboard) => setDefaultDashboard(dashboard.id)

const handleAction = ({ type, dashboard }) => {
  if (type === 'edit') return openForm('edit', dashboard)
  if (type === 'default') return markAsDefault(dashboard)
  if (type === 'clone') {
    return cloneDashboardApi(dashboard.id).then(() => emit('refresh'))
  }
  if (type === 'delete') {
    return dashboardRemoveSearchApi(dashboard.id).then(() => emit('refresh'))
  }
}
</script>

<style lang="less" scoped>
.db-listing__tabs {
  --detail-gutter: 12px;
  --text-base: var(--text-sm);

  // the overflow dropdown is not wanted here — the strip still scrolls on wheel/drag
  :deep(.@{ant-prefix}-tabs-nav-more) {
    display: none !important;
  }
}
</style>
