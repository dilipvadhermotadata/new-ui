<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      ref="list"
      as-table
      prepend-new-item
      scrollable
      :use-padding="false"
      :fetch-fn="getLdapConfigurations"
      :create-fn="addLdapConfigurations"
      :update-fn="updateLdapConfigurations"
      :delete-fn="deleteLdapConfigurations"
      :columns="tableColumns"
      :default-item="defaultItem"
      @form-hide="testProcessing = false"
    >
      <template v-slot:add-controls="{ create }">
        <MRow class="mb-4 px-2" :gutter="0">
          <MCol class="text-right" :size="12">
            <SelfServiceSettingsDrawer style="display: inline-flex" />
            <MButton class="mx-1" variant="primary" @click="create">
              {{ t('create_ldap_configurations') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_ldap_configurations', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template v-slot:form-items="{ item: ldapConfigurations, resetForm }">
        <LdapConfigurationsForm
          :reset-form="resetForm"
          :form-data="ldapConfigurations"
        ></LdapConfigurationsForm>
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing, validate }">
        <MButton
          id="test-connection-btn"
          variant="primary"
          :loading="testProcessing"
          @click="() => validate().then((response) => response && testConnection(item))"
        >
          {{ __t('test_connection') }}
        </MButton>
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template v-slot:urls="{ item, edit }">
        <td class="resource-link">
          <SelectedItemPills
            v-if="(item.urls || []).length"
            :value="(item.urls || []).map((url) => (typeof url === 'object' ? url.url : url))"
            :use-popover="false"
            :closable="false"
          />
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:frequency="{ item }">
        <td class="resource-link">
          {{ tc((item.schedule || {}).frequency || __t('not_scheduled')) }}
        </td>
      </template>
      <template v-slot:lastFiredTime="{ item }">
        <td class="resource-link">
          <template v-if="item.lastFiredTime">{{ datetime(item.lastFiredTime) }}</template>
          <template v-else> ---</template>
        </td>
      </template>
      <template v-slot:nextFireTime="{ item }">
        <td class="resource-link">
          <template v-if="item.nextFireTime">{{ datetime(item.nextFireTime) }}</template>
          <template v-else> ---</template>
        </td>
      </template>
      <template v-slot:executionStatus="{ item }">
        <td class="resource-link">
          {{ item.executionStatus || '---' }}
        </td>
      </template>
      <template v-slot:disabled="{ item }">
        <td class="resource-link">
          <MSwitch
            :checked="(item.schedule || {}).disabled === false"
            size="small"
            class="mr-2"
            :disabled="!(item.canEdit && (item.schedule || {}).frequency)"
            @change="
              updateLdapSchedule({
                id: item.id,
                disabled: !$event,
              })
            "
          />
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit, refreshList }">
        <td class="text-ellipsis">
          <div class="flex justify-left items-center">
            <LdapHistoryDrawer :resource-id="item.id" />
            <ImportLdapUser @done="handleImportUser(item.id)" @refresh="refreshList" />
            <ScheduleDrawer :item="item" :resource-id="item.id" @refresh="refreshList" />
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button cursor-pointer"
                  @click="edit"
                >
                  <MIcon size="lg" name="pencil" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: t('ldap_configurations') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import LdapConfigurationsForm from '../components/ldap-configurations-form.vue'
import ScheduleDrawer from '../components/schedule-drawer.vue'
import ImportLdapUser from '../components/import-ldap-user-btn.vue'
import LdapHistoryDrawer from '../components/ldap-history-drawer.vue'
import SelfServiceSettingsDrawer from '../components/self-service-settings-drawer.vue'
import SelectedItemPills from '@components/tree-picker/selected-item-pills.vue'

import {
  getLdapConfigurationsApi,
  createLdapConfigurationsApi,
  updateLdapConfigurationsApi,
  deleteLdapConfigurationsApi,
  getLdapImportUserApi,
  testLdapConfigurationApi,
  getLdapScheduleSearchByQualApi,
  toggleLdapScheduleApi,
} from '../api/ldap-configurations-api'

defineOptions({ name: 'LdapConfigurationsList' })

const { t, tc, __t } = useI18n()

const list = ref(null)
const testProcessing = ref(false)

const defaultItem = {
  attributes: {},
  blockUnFoundUser: true,
  serverType: 'microsoft_ad',
}

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: __t('urlcapital'), key: 'urls' },
  {
    name: __t('schedule_frequency'),
    key: 'frequency',
  },
  {
    name: tc('next_execution_time'),
    key: 'nextFireTime',
  },
  {
    name: __t('last_exeution_date'),
    key: 'lastFiredTime',
  },
  { name: __t('execution_status'), key: 'executionStatus' },
  { name: __t('schedule_enabled'), key: 'disabled' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '160px',
  },
]

function getLdapConfigurations(limit, offset) {
  return getLdapConfigurationsApi({}, limit, offset).then((data) => {
    let ldapItems = data.items
    const ldapTotal = data.total
    const ldapIds = data.items.map((i) => i.id)
    return getLdapScheduleSearchByQualApi({ ldapIds }).then((schedules) => {
      ldapItems = ldapItems.map((l) => ({
        ...l,
        disabled: (schedules.items || []).disabled,
        schedule: (schedules.items || []).find((s) => s.parentId === l.id) || {},
      }))
      return { items: ldapItems, total: ldapTotal }
    })
  })
}

function addLdapConfigurations(data) {
  const requestData = { ...data, enabled: true }
  return createLdapConfigurationsApi(requestData)
}

function updateLdapConfigurations(data) {
  return updateLdapConfigurationsApi(data).then(() => {
    refresh()
  })
}

function updateLdapSchedule(data) {
  return toggleLdapScheduleApi(data).then(() => {
    refresh()
  })
}

function deleteLdapConfigurations({ id }) {
  return deleteLdapConfigurationsApi(id)
}

function handleImportUser(id) {
  return getLdapImportUserApi(id).then(() => {
    refresh()
  })
}

function testConnection(item) {
  testProcessing.value = true
  testFn(item).finally(() => (testProcessing.value = false))
}

function testFn(data) {
  return testLdapConfigurationApi(data)
}

function refresh() {
  list.value?.refresh()
}
</script>
