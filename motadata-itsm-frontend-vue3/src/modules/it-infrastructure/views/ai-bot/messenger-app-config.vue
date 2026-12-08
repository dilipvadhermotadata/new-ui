<template>
  <div class="h-full">
    <FlotoCrudContainer
      v-if="componentKey === 'aiBot'"
      as-table
      :fetch-fn="getMessengerAppConfig"
      :create-fn="createMessengerAppConfig"
      :update-fn="updateMessengerAppConfig"
      :delete-fn="deleteMessengerAppConfig"
      :columns="tableColumns"
      :scrollable="false"
    >
      <template v-slot:add-controls="{ create }">
        <div class="flex justify-end">
          <MRow class="mb-4 mx-2" :gutter="0">
            <MCol :size="12" class="m-align-button">
              <MButton variant="primary" @click="create">
                {{ t('add_messenger_page') }}
              </MButton>
            </MCol>
          </MRow>
          <MessengerAppConfigSettingsDrawer />
        </div>
      </template>
      <template v-slot:form-header="{ item }">
        {{
          item.id
            ? t('edit_module', {
                module: t('messenger_page'),
              })
            : t('add_module', {
                module: t('messenger_page'),
              })
        }}
      </template>
      <template v-slot:form-items="{ item: messengerAppConfig, resetForm }">
        <MessengerAppConfigForm
          :form-data="messengerAppConfig"
          :reset-form="resetForm"
          :component-key="componentKey"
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
      <template v-slot:name="{ item }">
        <td class="text-ellipsis">
          {{ item.name || '---' }}
        </td>
      </template>
      <template v-slot:enabled="{ item }">
        <td class="text-ellipsis">
          {{ item.enabled ? tc('yes') : tc('no') }}
        </td>
      </template>
      <template v-slot:actions="{ remove, edit }">
        <td>
          <div style="display: inline-flex">
            <MTooltip>
              <template v-slot:trigger>
                <MButton variant="transparent" class="small-icon-button" @click="edit">
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <MTooltip>
              <template v-slot:trigger>
                <FlotoDeleteBtn
                  only-icon
                  size="lg"
                  :message="t('confirm_delete_item', { item: tc('messenger_page') })"
                  @confirm="remove"
                />
              </template>
              {{ tc('delete') }}
            </MTooltip>
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
    <div v-else>
      <FlotoContentLoader :loading="loading">
        <MRow :gutter="0" class="px-4">
          <MCol :size="6" auto-size>
            <FlotoForm layout="vertical" @submit="handleSubmit">
              <FlotoFormItem :label="__t('enabled')">
                <MSwitch
                  id="messenger-app-enabled"
                  :checked="formData.enabled"
                  :size="switchSize"
                  @change="
                    (v) => {
                      formData.enabled = v
                    }
                  "
                />
              </FlotoFormItem>
              <FlotoFormItem
                v-if="formData.enabled"
                id="client-id-input"
                v-model="formData.clientId"
                :placeholder="__t('client_id')"
                :label="__t('client_id')"
                rules="required"
              />
              <MDivider />
              <template v-slot:submit>
                <div class="flex justify-end">
                  <MButton id="update-btn" class="my-2" type="submit" :loading="processing">
                    {{ t('update') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    class="my-2"
                    :to="getModuleRoute('admin')"
                    as-button
                    variant="default"
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoForm>
          </MCol>
        </MRow>
      </FlotoContentLoader>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import MessengerAppConfigForm from './messenger-app-config-form.vue'
import {
  getMessengerAppConfigApi,
  updateMessengerAppConfigApi,
  createMessengerAppConfigApi,
  deleteMessengerAppConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import {
  getMessengerFromTicketApi,
  updateMessengerFromTicketApi,
} from '@/modules/it-infrastructure/api/messenger-from-ticket-api.js'
import MessengerAppConfigSettingsDrawer from './messenger-app-config-settings-drawer.vue'

defineOptions({ name: 'MessengerAppConfig' })

const props = defineProps({
  componentKey: { type: String, required: true },
})

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})

const tableColumns = [
  {
    name: tc('name'),
    key: 'name',
  },
  {
    name: tc('enabled'),
    key: 'enabled',
  },
  {
    name: tc('action', 2),
    key: 'actions',
  },
]

// created logic
if (props.componentKey !== 'aiBot') {
  getMessengerFromTicket()
}

function getMessengerAppConfig(limit, offset) {
  return getMessengerAppConfigApi(limit, offset)
}

function getMessengerFromTicket() {
  getMessengerFromTicketApi().then((data) => {
    formData.value = data
    loading.value = false
  })
}

function createMessengerAppConfig(data) {
  return createMessengerAppConfigApi(data)
}

function updateMessengerAppConfig(data) {
  return updateMessengerAppConfigApi(data)
}

function deleteMessengerAppConfig({ id }) {
  return deleteMessengerAppConfigApi(id)
}

function handleSubmit() {
  processing.value = true
  if (props.componentKey !== 'aiBot') {
    updateMessengerFromTicketApi(formData.value).then((data) => {
      formData.value = data
    })
  }
  processing.value = false
}
</script>
