<template>
  <FlotoCrudContainer
    ref="CustomSsoConfigListRef"
    :key="renderCount"
    as-table
    prepend-new-item
    :default-item="defaultData()"
    :fetch-fn="getCustomSsoConfigs"
    :delete-fn="deleteCustomSsoConfig"
    :create-fn="addCustomSsoConfig"
    :update-fn="updateCustomSsoConfig"
    :columns="tableColumns"
    scrollable
    :use-padding="false"
  >
    <template v-slot:add-controls="{ create, refreshList }">
      <MRow class="mb-4 !flex !items-stretch" :gutter="0">
        <MCol :size="6" class="!flex !items-stretch">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="tc('search')"
            @change="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="m-align-button !h-auto">
          <MButton class="!h-full" variant="primary" @click="create">
            {{ t('add_login_provider') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t('value_login_provider', { value: t(item.id ? 'edit' : 'add') }) }}
    </template>
    <template v-slot:form-items="{ item: CustomssoConfig }">
      <CustomCustomSsoConfigForm
        :form-data="CustomssoConfig"
        :custom-sso-provider-options="customSsoProviderOptions"
      />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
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
    <template v-slot:customSsoProvider="{ item }">
      <td class="text-ellipsis">
        {{
          (customSsoProviderOptions.find((i) => item.customSsoProvider === i.key) || {}).text ||
          '---'
        }}
      </td>
    </template>
    <template v-slot:customSsoEnabled="{ item, update }">
      <td>
        <MSwitch
          :checked="item.customSsoEnabled"
          size="small"
          class="mr-2"
          @change="update({ ...item, customSsoEnabled: $event })"
        />
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <div class="inline-flex">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" class="small-icon-button cursor-pointer" @click="edit">
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('login_provider') })"
            @confirm="remove"
          />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CustomCustomSsoConfigForm from './custom-sso-config-form.vue'
import {
  searchCustomSsoConfigApi,
  deleteCustomSsoConfigApi,
  updateCustomSsoConfigApi,
  createCustomSsoConfigApi,
} from '../../api/custom-sso-config-api'

defineOptions({ name: 'CustomCustomSsoConfigList' })

const { t, tc, __t } = useI18n()

const customSsoProviderOptions = [
  {
    text: 'Darwinbox',
    key: 'darwinbox',
    value: 'darwinbox',
  },
]

const searchTerm = ref('')
const renderCount = ref(1)
const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: tc('login_provider'), key: 'customSsoProvider' },
  { name: __t('sp_entity_id'), key: 'spEntityId' },
  { name: __t('enabled'), key: 'customSsoEnabled' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function defaultData() {
  const spEntityId = `serviceops-sp-${Math.floor(Math.random() * 10000000000)}`
  return {
    customSsoEnabled: true,
    customSsoProvider: 'darwinbox',
    spEntityId: spEntityId,
    attributes: {},
  }
}

function refresh() {
  renderCount.value++
}

function getCustomSsoConfigs(limit, offset) {
  return searchCustomSsoConfigApi({ name: searchTerm.value }, limit, offset)
}

function deleteCustomSsoConfig({ id }) {
  return deleteCustomSsoConfigApi(id).then((data) => {
    refresh()
    return data
  })
}

function updateCustomSsoConfig(data) {
  return updateCustomSsoConfigApi(data).then((d) => {
    refresh()
    return d
  })
}

function addCustomSsoConfig(data) {
  const requestData = { ...data }
  return createCustomSsoConfigApi(requestData).then((data) => {
    refresh()
    return data
  })
}
</script>
