<template>
  <FlotoFixedView>
    <FlotoPageHeader>
      <template #after-title>
        <ExportButton
          v-if="hasActiveSessions"
          :button-text="t('download')"
          class="mx-1"
          :header="`${t('download_user_sessions')}`"
          :file-name="`${tc('user_sessions')}`"
          :options="[
            { text: t('pdf'), value: 'pdf' },
            { text: t('excel'), value: 'excel' },
          ]"
          :default-data="{ exportFormat: 'pdf' }"
          :download-fn="handleDownload"
          :allow-password-protected="false"
        >
          <template #trigger>
            <MTooltip>
              <template #trigger>
                <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                  <MIcon name="download" size="md" />
                </MButton>
              </template>
              {{ tc('download') }}
            </MTooltip>
          </template>
        </ExportButton>
      </template>
    </FlotoPageHeader>
    <FlotoScrollView class="h-full">
      <FlotoCrudContainer
        ref="listRef"
        as-table
        prepend-new-item
        :scrollable="true"
        :immediate="false"
        :fetch-fn="getUserSessions"
        :delete-fn="terminateSession"
        :columns="tableColumns"
        :use-padding="false"
      >
        <template #form><span /></template>
        <template #name="{ item }">
          <td class="text-ellipsis">
            {{ item.name || '---' }}
          </td>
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
        <template #date="{ item }">
          <td class="text-ellipsis">
            {{ !item.date ? '---' : formatDate(item.date) }}
          </td>
        </template>
        <template #ipAddress="{ item }">
          <td>
            {{ item.ipAddress || '---' }}
          </td>
        </template>
        <template #browserName="{ item }">
          <td>
            <span v-if="item.browserName">
              {{ item.browserName }}
            </span>
            <span v-else> --- </span>
          </td>
        </template>
        <template #actions="{ item, remove }">
          <td :title="tc('terminate_session')">
            <FlotoDeleteBtn
              :message="t('ask_terminate_session')"
              class="ml-2"
              :disabled="
                ['Mobile App - Android', 'Mobile App - IOS'].indexOf(item.browserName) >= 0
              "
              @confirm="remove(item)"
            >
              <template #trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button"
                  :shadow="false"
                  @click="$emit('trigger')"
                >
                  <MIcon name="ban" size="lg" class="text-secondary-red" />
                </MButton>
              </template>
            </FlotoDeleteBtn>
          </td>
        </template>
      </FlotoCrudContainer>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { getUsersApi, getActiveTechniciansApi } from '@modules/users/users-api'
import { downloadAuditApi } from '../admin-audit-api'
import { terminateSessionApi } from '../user-sessions-api'
import GroupBy from 'lodash/groupBy'
import SortBy from 'lodash/sortBy'
import { transformUserForVuex } from '@data/user'
import datetime from '@/filters/datetime'
import ExportButton from '@modules/reports/components/export-button.vue'

defineOptions({ name: 'UserSessions' })

const { t, tc } = useI18n()

const tableColumns = [
  { name: `${tc('name')}`, key: 'name' },
  { name: `${tc('email')}`, key: 'email' },
  { name: `${tc('logon_name')}`, key: 'logonName', width: '150px' },
  { name: `${tc('login_date')}`, key: 'date' },
  { name: `${tc('login_ip_address')}`, key: 'ipAddress' },
  { name: `${tc('login_platform')}`, key: 'browserName' },
  { name: `${tc('action', 2)}`, key: 'actions' },
]

const listRef = ref(null)
const showConfirmModal = ref(false)
const cxoUsers = ref([])
const hasActiveSessions = ref(false)

function formatDate(timestamp) {
  return datetime(timestamp)
}

getUsers()

function getUsers() {
  const filter = { onlyCxoUser: true }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    cxoUsers.value = (data.items || []).map(transformUserForVuex)
    refresh()
  })
}

function terminateSession(item) {
  return terminateSessionApi(item.userId, item.ipAddress, item.sessionId).then(() => {
    refresh()
  })
}

function refresh() {
  listRef.value?.refresh()
}

function getUserSessions(limit, offset) {
  return getActiveTechniciansApi().then((data) => {
    const loggedInIds = Object.keys(data)
    const loggedInTechnicianDetails = []
    loggedInIds.forEach((id) => {
      data[id].forEach((t) => {
        const groupByToken = GroupBy(data[id], 'sessionId')
        const allSessions = []
        Object.keys(groupByToken).forEach((token) => {
          allSessions.push(SortBy(groupByToken[token], ['date'])[0])
        })
        allSessions.forEach((u) => {
          loggedInTechnicianDetails.push({
            id: `${u.sessionId}`,
            userId: id,
            ipAddress: u.ipAddress,
            date: u.date,
            name: u.name,
            email: u.email,
            logonName: u.logonName,
            sessionId: u.sessionId,
            browserName: u.browserName,
          })
        })
      })
    })
    hasActiveSessions.value = (loggedInTechnicianDetails || []).length > 0
    return { items: loggedInTechnicianDetails || [] }
  })
}

function handleDownload(data) {
  const requestData = {}
  requestData.model = Constants.USER_SESSION
  requestData.exportFormat = data.exportFormat
  return downloadAuditApi(requestData)
}
</script>
