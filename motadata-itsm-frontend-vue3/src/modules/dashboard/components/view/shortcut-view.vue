<template>
  <component
    :is="bare ? BareTile : DashboardTile"
    ref="tileRef"
    :tile-id="shortcut.i"
    :title="shortcutDetails.name || shortcut.name"
    :draggable="!disabled"
    :remove-message="__t('remove_from_dashboard', { item: __tc('shortcut') })"
    :can-edit="shortcutCanEdit"
    :show-edit="shouldShowViewIcon"
    :can-remove="!disabled && dashboardCanManage"
    @refresh="renderCount++"
    @edit="showWidgetForm"
    @remove="$emit('remove')"
  >
    <!-- see kpi-view: nothing animates for tiles that are not in the band yet. Once mounted,
         the crud container shows the chart loader through #waiting. -->
    <template #default="{ fullscreen }">
      <div v-if="!bare && !hasBeenVisible" class="flex-1" aria-hidden="true" />
      <!-- the tile's -mx-2 cancels its own card padding; the modal pane has none -->
      <div v-else class="flex flex-col flex-1 min-h-0" :class="bare ? 'p-3' : '-mx-2'">
        <FlotoScrollView thin class="flex-1 min-h-0 h-full">
          <!-- The tile is a preview capped at ten rows. Maximised it drops the cap, so the
             container falls back to the user's page size and pages the whole list — the
             same thing shortcut-viewer.vue shows behind View All. The key remounts it so
             the new page size is actually fetched. -->
          <FlotoCrudContainer
            :key="`${renderCount}-${fullscreen}`"
            :fetch-fn="fetchShortCutPreview"
            :per-page="fullscreen ? undefined : PREVIEW_PAGE_SIZE"
            :columns="shortcutColumns"
            :scroll-show-duration="0"
            message-size="small"
            as-table
          >
            <!-- #waiting is the first load; the container keeps #loading for load-more only -->
            <template #waiting>
              <ChartLoader />
            </template>
            <template #add-controls><span /></template>
            <template #form>
              <span />
            </template>
            <template #approvalRequesterName="{ item }">
              <td class="text-ellipsis">
                <FlotoLink
                  :to="{
                    name: 'my-approval.view',
                    params: { id: item.approverId },
                  }"
                  target="_blank"
                >
                  {{ item.approvalRequesterName }}
                </FlotoLink>
              </td>
            </template>
            <template #approvalCreatedTime="{ item }">
              <td class="text-ellipsis">
                {{ formatDateTime(item.createdAt) }}
              </td>
            </template>
            <template #approvalType="{ item }">
              <td class="text-ellipsis">
                <MTag
                  v-if="item.approvalType"
                  variant="neutral-lighter"
                  class="cursor-default"
                  :closable="false"
                >
                  {{ t(item.approvalType) }}
                </MTag>
                <span v-else>---</span>
              </td>
            </template>
            <template #status="{ item }">
              <td class="text-ellipsis">
                <FlotoStatusPicker
                  :model-value="item.statusId"
                  :module-name="currentModuleName"
                  disabled
                />
              </td>
            </template>
            <template #priority="{ item }">
              <td class="text-ellipsis">
                <FlotoPriorityPicker :model-value="item.priorityId" disabled />
              </td>
            </template>
            <template #taskReference="{ item }">
              <td class="text-ellipsis">
                <template v-if="item.parentId">
                  <template
                    v-if="
                      [
                        CONSTANTS.REQUEST,
                        CONSTANTS.PROBLEM,
                        CONSTANTS.CHANGE,
                        CONSTANTS.RELEASE,
                      ].indexOf(item.moduleName) >= 0
                    "
                  >
                    <FlotoLink
                      :to="{
                        name: 'ticket.view',
                        params: {
                          id: item.parentId,
                          ticketType: item.moduleName,
                        },
                      }"
                      target="_blank"
                    >
                      {{ item.reference }}
                    </FlotoLink>
                  </template>
                  <template v-if="[CONSTANTS.PROJECT].indexOf(item.moduleName) >= 0">
                    <FlotoLink
                      :to="{
                        name: 'project.view',
                        params: { id: item.parentId },
                      }"
                      target="_blank"
                    >
                      {{ item.reference }}
                    </FlotoLink>
                  </template>
                </template>
                <template v-else> --- </template>
              </td>
            </template>
            <template #requestSubject="{ item }">
              <td class="text-ellipsis">
                <ResourceListTitle
                  :name="item.name"
                  :subject="item.subject"
                  open-in-new-tab
                  :link="{
                    name: 'ticket.view',
                    params: { id: item.id, ticketType: CONSTANTS.REQUEST },
                  }"
                />
              </td>
            </template>
            <template #requestRequester="{ item }">
              <td class="text-ellipsis">
                <FlotoUserDrawer :user-id="item.requesterId" />
              </td>
            </template>
            <template #taskSubject="{ item, remove, update }">
              <td class="text-ellipsis">
                <FlotoTaskDrawer
                  :default-task="item"
                  disabled
                  @remove="remove(item)"
                  @update="update"
                >
                  <template #trigger="{ open }">
                    <a @click="open">
                      <ResourceListTitle
                        :name="item.name"
                        :user-id="item.owner"
                        :subject="item.subject"
                        :created-at="item.createdAt"
                      />
                    </a>
                  </template>
                </FlotoTaskDrawer>
              </td>
            </template>
            <template #userId="{ item }">
              <td v-if="item.userId" class="text-ellipsis">
                <FlotoUserDrawer :user-id="item.userId" />
              </td>
              <td v-else>---</td>
            </template>
            <template #email="{ item }">
              <td class="text-ellipsis">
                {{ item.email || '---' }}
              </td>
            </template>
            <template #logonName="{ item }">
              <td class="text-ellipsis">
                {{ item.logonName || '---' }}
              </td>
            </template>
            <template #no-data>
              <WidgetNoData />
            </template>
          </FlotoCrudContainer>
        </FlotoScrollView>
        <!-- maximised, the list pages everything, so a "shown of total" count would lie -->
        <div
          v-if="!fullscreen && shortcutItems.length"
          class="flex flex-none items-center justify-between gap-2 px-3 pt-2 border-t border-line text-xs text-[var(--neutral-light)]"
        >
          <span>
            {{ t('records_shown_of_total', { shown: shortcutItems.length, total: shortcutTotal }) }}
          </span>
          <FlotoLink
            v-if="viewAllLink"
            :to="viewAllLink"
            class="inline-flex items-center gap-1 text-sm font-semibold"
          >
            {{ t('view_all') }}
            <MIcon name="chevron-right" size="md" />
          </FlotoLink>
        </div>
      </div>
    </template>
  </component>
</template>

<script setup>
import { ref, shallowRef, computed, watch, h } from 'vue'
import { useI18n } from '@/composables/useI18n'
import WidgetNoData from './widget-no-data.vue'
import { cloneDeep } from 'lodash-es'
import moment from 'moment'
import { generateId } from '@/utils/id'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { useLazyVisibility } from '@/composables/useLazyVisibility'
import { useDashboardApi } from '../../composables/useDashboardApi'
import DashboardTile from '../dashboard-tile.vue'
import ChartLoader from '../chart-loader.vue'
import CONSTANTS from '@/constants'

defineOptions({ name: 'ShortcutView' })

const props = defineProps({
  shortcut: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  filters: { type: Object, required: true },
  isOutOfSync: { type: Boolean, default: false },
  dashboardCanManage: { type: Boolean, default: true },
  // just the list, no tile chrome — the edit modal previews it this way
  bare: { type: Boolean, default: false },
})

// the modal is teleported out of the board's lazy scroll root, so bare skips that gate too
const BareTile = {
  inheritAttrs: false,
  setup:
    (_, { slots }) =>
    () =>
      h(
        'div',
        { class: 'flex flex-col flex-1 self-stretch min-h-0' },
        slots.default?.({ fullscreen: false })
      ),
}

const emit = defineEmits(['remove', 'edit'])

const { t, tc, __t, __tc } = useI18n()
const { getShortcutPreviewApi } = useDashboardApi()

const tileRef = ref(null)
const rootEl = computed(() => tileRef.value?.$el)
const { hasBeenVisible } = useLazyVisibility(rootEl)

const error = ref(null)
const shortcutColumns = shallowRef([])
const shortcutDetails = shallowRef({})
const renderCount = ref(1)
const shortcutItems = shallowRef([])

// Define column configurations
const approvalColumns = [
  {
    name: tc('requester_name'),
    key: 'approvalRequesterName',
    minWidth: '150px',
    width: '150px',
  },
  {
    name: tc('created_time'),
    key: 'approvalCreatedTime',
    minWidth: '150px',
    width: '150px',
  },
  {
    name: tc('subject'),
    key: 'subject',
    width: '40%',
    minWidth: '40%',
  },
  {
    name: tc('type'),
    key: 'approvalType',
    minWidth: '150px',
    width: '150px',
  },
]

const requestColumns = [
  {
    name: t('subject'),
    key: 'requestSubject',
    minWidth: '200px',
    width: '200px',
  },
  {
    name: tc('requester'),
    key: 'requestRequester',
    minWidth: '150px',
    width: '150px',
  },
  {
    name: t('status'),
    key: 'status',
    width: '160px',
    minWidth: '160px',
  },
  {
    name: t('priority'),
    key: 'priority',
    minWidth: '120px',
    width: '120px',
  },
]

const taskColumns = [
  {
    name: t('subject'),
    key: 'taskSubject',
    width: '160px',
    minWidth: '150px',
  },
  {
    name: t('reference'),
    key: 'taskReference',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: t('status'),
    key: 'status',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: t('priority'),
    key: 'priority',
    width: '120px',
    minWidth: '120px',
  },
]

const online_technicianColumns = [
  {
    name: tc('name'),
    key: 'userId',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: tc('email'),
    key: 'email',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: tc('logon_name'),
    key: 'logonName',
    width: '100px',
    minWidth: '100px',
  },
]

const shouldShowViewIcon = computed(() => {
  if (props.disabled) return false
  if (error.value && error.value.response && error.value.response.status === 403) {
    return false
  }
  return true
})

const currentModuleName = computed(() => {
  if (props.shortcut.shortCutType === 'task') {
    return CONSTANTS.TASK
  }
  if (props.shortcut.shortCutType === 'request') {
    return CONSTANTS.REQUEST
  }
  if (props.shortcut.shortCutType === 'online_technician') {
    return CONSTANTS.USER
  }
  return undefined
})

const viewAllLink = computed(() => {
  if (!shortcutItems.value.length) return null

  if (props.shortcut.shortCutType === 'task') {
    return {
      name: 'my-tasks',
      state: { qualification: 'my tasks' },
    }
  }
  if (props.shortcut.shortCutType === 'request') {
    return {
      name: 'ticket',
      params: {
        ticketType: CONSTANTS.REQUEST,
      },
      state: { qualification: 'my unresolved requests' },
    }
  }
  if (props.shortcut.shortCutType === 'approval') {
    return { name: 'my-approval' }
  }
  if (props.shortcut.shortCutType === 'online_technician') {
    return {
      name: 'user-sessions',
      state: { id: props.shortcut.id },
      query: props.filters,
    }
  }
  return {
    name: 'dashboard.view-shortcut',
    params: { id: props.shortcut.id },
    query: props.filters,
  }
})

const shortcutCanEdit = computed(() => {
  return shortcutDetails.value.canEdit && props.dashboardCanManage
})

const PREVIEW_PAGE_SIZE = 10
const shortcutTotal = ref(0)

const formatDateTime = (timestamp) => {
  return moment(timestamp).format('MMM DD, YYYY h:mm A')
}

// limit/offset come from the paginated list — hardcoding them pinned every page to the
// first ten rows, so paging past page one refetched the same items.
const fetchShortCutPreview = (limit, offset) => {
  return getShortcutPreviewApi(
    props.shortcut.id,
    props.shortcut.shortCutType,
    props.filters,
    limit || PREVIEW_PAGE_SIZE,
    offset
  )
    .then((data) => {
      if (!props.shortcut.shortCutType) {
        let columns = []
        if (data.items.length) {
          const item = data.items[0]
          columns = Object.keys(data.items[0])
          if (!('id' in item)) {
            data.items = data.items.map((i) => ({ ...i, id: generateId() }))
          }
        }
        shortcutColumns.value = columns.map((c) => ({ name: c, key: c }))
      } else {
        const columnMap = {
          approval: approvalColumns,
          request: requestColumns,
          task: taskColumns,
          online_technician: online_technicianColumns,
        }
        shortcutColumns.value = columnMap[props.shortcut.shortCutType] || []
      }
      shortcutDetails.value = data.shortcutDetails
      shortcutItems.value = data.items || []
      shortcutTotal.value = data.total ?? shortcutItems.value.length
      return data
    })
    .catch((e) => {
      error.value = e
      throw e
    })
}

// see widget-view: the board's single editor opens on this, the same modal that created it
const showWidgetForm = () => {
  emit('edit', {
    item: { ...cloneDeep(shortcutDetails.value), type: 'shortcut', canEdit: shortcutCanEdit.value },
    preview: props.shortcut,
  })
}

watch(
  () => props.filters,
  () => {
    renderCount.value++
  },
  { deep: true }
)

watch(
  () => props.isOutOfSync,
  (newVal) => {
    if (newVal) {
      renderCount.value++
    }
  }
)
</script>
