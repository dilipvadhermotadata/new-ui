<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    :fetch-fn="getNotifications"
    :update-fn="updateNotification"
    :delete-fn="deleteNotification"
    :columns="tableColumns"
    :use-padding="false"
  >
    <template #add-controls="{ refreshList }">
      <MRow :gutter="0" class="!flex !items-stretch">
        <MCol :size="6" class="!flex !items-stretch">
          <MInput
            id="search-box"
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
          <AutomationFilterPicker
            class="!h-full"
            :model-value="filterType"
            @change="($event) => handleFilteTypeChange($event, refreshList)"
          />
        </MCol>
        <MCol :size="6" class="text-right">
          <slot name="add-controls" :email-notifications="emailNotifications" />
          <EmailSettingsDrawer v-if="currentModule !== Constants.SERVICE_CATALOG" />
        </MCol>
      </MRow>

      <FlotoModuleTabs
        v-if="!parentModule"
        :model-value="currentModule"
        class="mt-4"
        :excluded-modules="
          hasRequestModule
            ? [Constants.ADMIN]
            : hasProjectModule
              ? [Constants.ADMIN, Constants.AUTO_TICKET_CREATE]
              : [Constants.ADMIN, Constants.AUTO_TICKET_CREATE, Constants.AUTO_TASK_CREATE]
        "
        show-asset-update-module
        @change="handleModuleChange($event, refreshList)"
      />
    </template>
    <template #name="{ item }">
      <td class="resource-link">
        <FlotoLink
          :to="
            getModuleRoute('event-notifications', 'edit', {
              params: {
                id: item.id,
                moduleName: currentModule ? currentModule : item.moduleName,
              },
              query: {
                parentId: parentResourceId,
              },
            })
          "
        >
          {{ item.name }}
        </FlotoLink>
      </td>
    </template>
    <template #enabled="{ item, update }">
      <td align="center">
        <MSwitch
          :checked="item.enabled"
          :disabled="
            [
              'Notify user when delegate approval is expired/ended',
              'Notify User Removed As a Delegate Approver',
              'Notify User Added As a Delegate Approver',
            ].indexOf(item.name) === -1 && item.moduleName === Constants.USER
              ? true
              : item.alwaysEnable
          "
          size="small"
          class="mr-2"
          @change="update({ ...item, disabled: !$event })"
        />
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td>
        <span class="flex items-center">
          <FlotoLink
            :to="
              getModuleRoute('event-notifications', 'edit', {
                params: {
                  id: item.id,
                  moduleName: currentModule ? currentModule : item.moduleName,
                  parentId: parentResourceId,
                },
                query: {
                  parentId: parentResourceId,
                },
              })
            "
          >
            <MTooltip>
              <template #trigger>
                <MButton variant="transparent" class="small-icon-button">
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
          </FlotoLink>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            class="mx-2"
            :class="{ invisible: !supportDelete }"
            :message="t('confirm_delete_item', { item: tc('email_notification') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import AutomationFilterPicker from '@/components/automation-filter-picker.vue'
import {
  getNotificationsApi,
  toggleEnableApi,
  deleteNotificationApi,
} from '../email-notification-api'
import EmailSettingsDrawer from '../components/email-settings-drawer.vue'

defineOptions({ name: 'EmailNotificationList' })

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  supportDelete: { type: Boolean, default: false },
})

const emit = defineEmits(['delete-notification'])

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()
const { availableModules } = useLicenseComputed()

const listRef = ref(null)

// Vue 2 data() equivalent — runs before first render
let moduleName = route.query.moduleName
if (
  [
    Constants.ASSET_HARDWARE,
    Constants.ASSET_SOFTWARE,
    Constants.ASSET_NON_IT,
    Constants.ASSET_CONSUMABLE,
    Constants.SOFTWARE_LICENSE,
  ].indexOf(moduleName) >= 0
) {
  moduleName = Constants.ASSET
}

const filterType = ref(null)
const emailNotifications = ref([])
const currentModule = ref(props.parentModule || moduleName || Constants.REQUEST)
const searchTerm = ref('')
const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

const hasRequestModule = computed(() => {
  return availableModules.value.indexOf(Constants.REQUEST) >= 0
})

const hasProjectModule = computed(() => {
  return availableModules.value.indexOf(Constants.PROJECT) >= 0
})

function handleFilteTypeChange(value, refreshListFn) {
  filterType.value = value
  refreshListFn()
}

// Skip FlotoModuleTabs initial @change (immediate watcher fires before FlotoCrudContainer auto-fetch)
let initialized = false
onMounted(() => {
  initialized = true
})

function handleModuleChange(m, refreshListFn) {
  if (m === currentModule.value) return
  currentModule.value = m
  if (!initialized) return
  refreshListFn()
}

function getNotifications(limit, offset) {
  return getNotificationsApi(
    {
      moduleName: currentModule.value,
      name: searchTerm.value,
      parentId: props.parentResourceId,
      filterType: filterType.value,
    },
    limit,
    offset,
    {
      ...(currentModule.value === Constants.ASSET_UPDATE
        ? { workflowCategory: Constants.MAKER_CHECKER }
        : {}),
    }
  ).then((data) => {
    emailNotifications.value = data.items
    return data
  })
}

function updateNotification(item) {
  return toggleEnableApi(item.moduleName, item.id, {
    disabled: item.disabled,
  })
}

function deleteNotification(item) {
  return deleteNotificationApi(item.moduleName, item.id).then(() => {
    emit('delete-notification')
  })
}

function refresh() {
  listRef.value.refresh()
}

defineExpose({ refresh })
</script>
