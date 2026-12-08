<template>
  <FlotoCrudContainer
    as-table
    :fetch-fn="getNotifications"
    :update-fn="updateNotification"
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
      </MRow>
      <FlotoModuleTabs
        :model-value="currentModule"
        class="mt-4"
        :available-modules="smsAvailableModules"
        @change="handleModuleChange($event, refreshList)"
      />
    </template>
    <template #name="{ item }">
      <td class="resource-link">
        <FlotoLink
          :to="
            getModuleRoute('event-notifications', 'sms-edit', {
              params: { id: item.id, moduleName: item.moduleName },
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
          size="small"
          class="mr-2"
          @change="update({ ...item, disabled: !$event })"
        />
      </td>
    </template>
    <template #actions="{ item }">
      <td>
        <span class="flex items-center">
          <FlotoLink
            :to="
              getModuleRoute('event-notifications', 'sms-edit', {
                params: { id: item.id, moduleName: item.moduleName },
              })
            "
            class="mr-2"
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
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import AutomationFilterPicker from '@/components/automation-filter-picker.vue'
import { getNotificationsApi, toggleEnableApi } from '../event-notifications-api'
import { availableModules as smsAvailableModules } from '../helpers/utils'

defineOptions({ name: 'SmsNotificationList' })

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()

let moduleName = route.query.moduleName

const filterType = ref(null)
const currentModule = ref(moduleName || Constants.REQUEST)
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
      filterType: filterType.value,
    },
    limit,
    offset
  )
}

function updateNotification(item) {
  return toggleEnableApi(item.moduleName, item.id, {
    disabled: item.disabled,
  })
}
</script>
