<template>
  <FlotoFixedView>
    <FlotoScrollView class="h-full">
      <FlotoCrudContainer
        ref="listRef"
        as-table
        prepend-new-item
        :fetch-fn="getIpAddressRestriction"
        :delete-fn="deleteIpAddressRestriction"
        :create-fn="createIpAddressRestriction"
        :update-fn="updateIpAddressRestriction"
        :columns="tableColumns"
        :default-item="defaultData"
        :use-padding="false"
      >
        <template #add-controls="{ create }">
          <MRow class="mb-4" :gutter="0">
            <MCol :size="12" class="!flex justify-end">
              <MButton variant="primary" @click="create">
                {{ t('create_ip_address_restriction') }}
              </MButton>
            </MCol>
          </MRow>
        </template>
        <template #form-header="{ item }">
          {{ t('value_ip_address_restriction', { value: t(item.id ? 'edit' : 'create') }) }}
        </template>
        <template #form-items="{ item: ipAddressRestriction, resetForm }">
          <IpAddressRestrictionForm :form-data="ipAddressRestriction" :reset-form="resetForm" />
        </template>
        <template #form-actions="{ submit, cancel, item, processing }">
          <MButton id="update-save-btn" :loading="processing" @click="submit">
            {{ t(item.id ? 'update' : 'save') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">
            {{ t('cancel') }}
          </MButton>
        </template>
        <template #name="{ item, edit }">
          <td class="resource-link">
            <FlotoAnchorLink @click="edit">
              {{ item.name }}
            </FlotoAnchorLink>
          </td>
        </template>
        <template #ipAddressRestrictionType="{ item }">
          <td class="text-ellipsis">
            {{
              item.ipAddressRestrictionType
                ? (
                    ipAddressRestrictionTypeOptions.find(
                      (i) => i.key === item.ipAddressRestrictionType
                    ) || {}
                  ).text
                : ''
            }}
          </td>
        </template>
        <template #restrictedUserType="{ item }">
          <td class="text-ellipsis">
            {{
              item.restrictedUserType
                ? (restrictedUserTypeOptions.find((i) => i.key === item.restrictedUserType) || {})
                    .text
                : ''
            }}
          </td>
        </template>
        <template #ipRangeType="{ item }">
          <td class="text-ellipsis">
            {{
              item.ipRangeType
                ? (ipRangeTypeOptions.find((i) => i.key === item.ipRangeType) || {}).text
                : ''
            }}
          </td>
        </template>
        <template #ipRangeStart="{ item }">
          <td class="text-ellipsis">
            {{ item.ipRangeStart || '---' }}
          </td>
        </template>
        <template #ipRangeEnd="{ item }">
          <td class="text-ellipsis">
            {{ item.ipRangeEnd || '---' }}
          </td>
        </template>
        <template #ipList="{ item }">
          <td class="text-ellipsis">
            {{ item.ipList || '---' }}
          </td>
        </template>
        <template #isEnable="{ item, update }">
          <td>
            <MSwitch
              size="small"
              :checked="item.isEnable"
              @change="update({ ...item, isEnable: $event })"
            >
              <template #checked>
                {{ t('yes') }}
              </template>
              <template #unchecked>
                {{ t('no') }}
              </template>
            </MSwitch>
          </td>
        </template>
        <template #actions="{ item, remove, edit }">
          <td class="text-ellipsis">
            <div class="flex items-center">
              <MTooltip>
                <template #trigger>
                  <MButton
                    variant="transparent"
                    class="small-icon-button"
                    :shadow="false"
                    @click="edit"
                  >
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
              <FlotoDeleteBtn
                only-icon
                size="lg"
                :message="
                  t('confirm_delete_item', {
                    item: tc('ip_address_restriction'),
                  })
                "
                @confirm="remove"
              />
            </div>
          </td>
        </template>
      </FlotoCrudContainer>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  ipRangeTypeOptions as getIpRangeTypeOptions,
  ipAddressRestrictionTypeOptions as getIpAddressRestrictionTypeOptions,
  restrictedUserTypeOptions as getRestrictedUserTypeOptions,
} from '../helpers/option-map'
import IpAddressRestrictionForm from './ip-address-restriction-form.vue'
import {
  getIpAddressRestrictionApi,
  deleteIpAddressRestrictionApi,
  createIpAddressRestrictionApi,
  updateIpAddressRestrictionApi,
} from '../ip-address-restriction-api'

defineOptions({ name: 'IpAddressRestrictionList' })

const { t, tc, __t } = useI18n()

const ipRangeTypeOptions = getIpRangeTypeOptions()
const ipAddressRestrictionTypeOptions = getIpAddressRestrictionTypeOptions()
const restrictedUserTypeOptions = getRestrictedUserTypeOptions()

const defaultData = {
  ipAddressRestrictionType: 'ipv4',
  ipRangeType: 'specific_range',
}

const tableColumns = ref([
  { name: `${t('name')}`, key: 'name' },
  { name: `${tc('ip_range_type')}`, key: 'ipRangeType' },
  { name: `${__t('ip_address_restriction_type')}`, key: 'ipAddressRestrictionType' },
  { name: `${__t('allowed_user_type')}`, key: 'restrictedUserType' },
  { name: `${__t('ip_range_start')}`, key: 'ipRangeStart' },
  { name: `${__t('ip_range_end')}`, key: 'ipRangeEnd' },
  { name: `${__t('ip_addresses')}`, key: 'ipList' },
  { name: `${tc('enable')}`, key: 'isEnable' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '120px' },
])

const listRef = ref(null)

function getIpAddressRestriction(limit, offset) {
  return getIpAddressRestrictionApi(limit, offset)
}

function deleteIpAddressRestriction({ id }) {
  return deleteIpAddressRestrictionApi(id)
}

function createIpAddressRestriction(data) {
  const requestData = { ...data, enabled: true }
  return createIpAddressRestrictionApi(requestData)
}

function updateIpAddressRestriction(data) {
  return updateIpAddressRestrictionApi(data)
}

function refresh() {
  listRef.value?.refresh()
}
</script>
