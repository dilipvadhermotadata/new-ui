<template>
  <div class="flex flex-col h-full">
    <FlotoCrudContainer
      as-table
      :fetch-fn="fetchTokens"
      :columns="tableColumns"
      :show-action-column="false"
      class="mt-4"
    >
      <template v-slot:osVariant="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.osVariant) || '---' }}
        </td>
      </template>
      <template v-slot:name="{ item }">
        <td class="text-ellipsis">
          {{ item.name || '---' }}
        </td>
      </template>
      <template v-slot:endDate="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.endDate">
            {{ datetime(item.endDate) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:lastRepoSyncTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.lastRepoSyncTime">
            {{ datetime(item.lastRepoSyncTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:actions="{ item, refreshList }">
        <td class="text-ellipsis">
          <MPopover
            :open="activeItemId === item.id"
            placement="bottomRight"
            :overlay-style="{ width: '400px' }"
            @update:open="(val) => handleOpenChange(val, item.id)"
          >
            <template #trigger>
              <MTooltip :disabled="activeItemId === item.id">
                <template #trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="key" size="lg" />
                  </MButton>
                </template>
                {{ t('set_registration_code') }}
              </MTooltip>
            </template>
            <template #content>
              <FlotoForm @submit="saveRegistrationCode(item, refreshList)">
                <div class="flex justify-between items-center mb-1">
                  <h5 class="text-primary font-semibold m-0">
                    {{ t('set_registration_code') }}
                  </h5>
                </div>
                <div class="text-neutral-darker text-sm mb-4">
                  {{ t('add_a_suse_registration_code_to_enable_access') }}
                </div>
                <PasswordInput
                  v-model="registrationCode"
                  placeholder="Ex.9FQ8L2K7MZ4A6R"
                  :validation-label="t('registration_code')"
                  :label="t('registration_code')"
                  class="mb-4"
                  rules="required"
                />
                <template v-slot:submit="{ submit }">
                  <div class="flex justify-end gap-2 pt-2 border-t border-neutral-light">
                    <MButton :loading="processing" class="mr-2" @click="submit">
                      {{ t('save') }}
                    </MButton>
                    <MButton variant="default" :disabled="processing" @click="hidePopover">
                      {{ t('cancel') }}
                    </MButton>
                  </div>
                </template>
              </FlotoForm>
            </template>
          </MPopover>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { getSuseTokensApi, updateSuseTokenApi } from '../../../api/suse-enterprise-linux-api'
import PasswordInput from '@components/password-input.vue'

defineOptions({ name: 'SuseConfiguration' })

const { t, tc } = useI18n()

const activeItemId = ref(null)
const processing = ref(false)
const registrationCode = ref('')

const tableColumns = [
  { name: tc('os_variant'), key: 'osVariant' },
  { name: tc('name'), key: 'name' },
  { name: tc('expiry_at'), key: 'endDate' },
  { name: tc('last_sync_time'), key: 'lastRepoSyncTime' },
  { name: tc('actions'), key: 'actions', width: '100px' },
]

function fetchTokens(limit, offset) {
  return getSuseTokensApi(limit, offset)
}

function handleOpenChange(open, itemId) {
  activeItemId.value = open ? itemId : null
  if (open) {
    registrationCode.value = ''
  }
}

function hidePopover() {
  activeItemId.value = null
}

function saveRegistrationCode(item, refresh) {
  processing.value = true
  updateSuseTokenApi(item.id, {
    token: registrationCode.value,
  })
    .then(() => {
      processing.value = false
      hidePopover()
      if (refresh) refresh()
    })
    .catch(() => {
      processing.value = false
    })
}
</script>
