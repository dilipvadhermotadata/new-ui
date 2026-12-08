<template>
  <FlotoAnchorLink :aria-label="tc('show_history')" @click="triggerDrawer">
    <slot name="trigger">
      <MTooltip>
        <template v-slot:trigger>
          <MButton variant="transparent" class="small-icon-button cursor-pointer">
            <MIcon name="history" size="lg" />
          </MButton>
        </template>
        {{ tc('show_history') }}
      </MTooltip>
    </slot>
    <FlotoDrawer width="60%" :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template v-slot:title>
        {{ t('user_import_config_history') }}
      </template>
      <template v-slot:trigger>
        <span />
      </template>
      <FlotoCrudContainer
        ref="list"
        as-table
        prepend-new-item
        :fetch-fn="fetchFn"
        :columns="tableColumns"
      >
        <template v-slot:ssoProvider="{ item }">
          <td class="text-ellipsis">
            {{ tc(item.ssoProvider) || '---' }}
          </td>
        </template>
        <template v-slot:createdTime="{ item }">
          <td class="text-ellipsis">
            {{ !item.createdTime ? '---' : datetime(item.createdTime) }}
          </td>
        </template>
        <template v-slot:totalFetchedUsers="{ item }">
          <td class="text-ellipsis">
            {{ item.totalFetchedUsers || '---' }}
          </td>
        </template>
        <template v-slot:totalCreatedUsers="{ item }">
          <td class="text-ellipsis">
            <ImportUserProgressDrawer
              v-if="item.totalCreatedUsers > 0"
              :module-name="moduleName"
              :resource="item"
              :users="item.totalCreatedUsers"
              user-type="created_user"
            />
            <span v-else>{{ item.totalCreatedUsers || '---' }}</span>
          </td>
        </template>
        <template v-slot:totalFailedUsers="{ item }">
          <td class="text-ellipsis">
            <ImportUserProgressDrawer
              v-if="item.totalFailedUsers > 0"
              :module-name="moduleName"
              :resource="item"
              :users="item.totalFailedUsers"
              user-type="failed_user"
            />
            <span v-else>{{ item.totalFailedUsers || '---' }}</span>
          </td>
        </template>
        <template v-slot:totalDeletedUsers="{ item }">
          <td class="text-ellipsis">
            <ImportUserProgressDrawer
              v-if="item.totalDeletedUsers > 0"
              :module-name="moduleName"
              :resource="item"
              :users="item.totalDeletedUsers"
              user-type="deleted_user"
            />
            <span v-else>{{ item.totalDeletedUsers || '---' }}</span>
          </td>
        </template>
        <template v-slot:totalUnblockUsers="{ item }">
          <td class="text-ellipsis">
            <ImportUserProgressDrawer
              v-if="item.totalUnblockUsers > 0"
              :module-name="moduleName"
              :resource="item"
              :users="item.totalUnblockUsers"
              user-type="unblocked_user"
            />
            <span v-else>{{ item.totalUnblockUsers || '---' }}</span>
          </td>
        </template>
        <template v-slot:totalUpdatedUsers="{ item }">
          <td class="text-ellipsis">
            {{ item.totalUpdatedUsers || '---' }}
          </td>
        </template>
      </FlotoCrudContainer>
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFilters } from '@/filters'
import Constants from '@/constants'
import { getSsoUserImportHistoryApi } from '@/modules/it-infrastructure/api/user-import-api'
import ImportUserProgressDrawer from '../import-users-progress-drawer.vue'

defineOptions({ name: 'UserImportHistoryDrawer' })

const props = defineProps({
  resourceId: { type: Number, required: true },
})

const { t, tc } = useI18n()
const { datetime } = useFilters()

const moduleName = Constants.SSO_PROGRESS_DATA
const isDrawerOpen = ref(false)
const tableColumns = [
  {
    name: tc('sso_provider'),
    key: 'ssoProvider',
  },
  {
    name: tc('created_date'),
    key: 'createdTime',
  },
  {
    name: tc('total_fetched_users'),
    key: 'totalFetchedUsers',
  },
  {
    name: tc('total_created_users'),
    key: 'totalCreatedUsers',
  },
  {
    name: tc('total_failed_users'),
    key: 'totalFailedUsers',
  },
  {
    name: tc('total_deleted_users'),
    key: 'totalDeletedUsers',
  },
  {
    name: tc('total_unblocked_users'),
    key: 'totalUnblockUsers',
  },
  {
    name: tc('total_updated_users'),
    key: 'totalUpdatedUsers',
  },
]

function triggerDrawer() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 100)
}

function fetchFn(limit, offset) {
  return getSsoUserImportHistoryApi(props.resourceId, limit, offset).then((data) => {
    return data
  })
}

function handleHide() {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}
</script>
