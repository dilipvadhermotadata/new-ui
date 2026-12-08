<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :selectable="selectable"
    prepend-new-item
    :fetch-fn="getCredentialProfile"
    :update-fn="updateCredentialProfile"
    :delete-fn="deleteCredentialProfile"
    :columns="tableColumns"
    :create-fn="addCredentialProfile"
    v-bind="$attrs"
    @selection-change="emit('selection-change', $event)"
    @pageChange="bulkUpdateErrors = null"
  >
    <template v-slot:add-controls="{ refreshList, create }">
      <MRow :gutter="0" class="!flex !items-stretch mb-2">
        <MCol class="!flex !items-stretch">
          <MInput
            v-model="searchTerm"
            class="search-box mx-1"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
          <FlotoDropdownPicker
            v-if="allowBulkAction"
            :options="filterOptions"
            :model-value="filterType"
            class="mx-1 !h-full"
            @update:model-value="handleFilterChange($event, refreshList)"
          >
            <template v-slot:trigger>
              <MButton
                id="all-btn"
                variant="neutral-lighter"
                :shadow="false"
                class="!flex items-center !h-full"
                @keydown="handleKeyDown"
              >
                {{ filterType ? t(filterType) : t('all') }}

                <MIcon name="filter" size="lg" />
              </MButton>
            </template>
          </FlotoDropdownPicker>
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                id="refresh-btn"
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                class="mx-1"
                @click="refreshList"
              >
                <MIcon name="sync" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
        </MCol>
        <MCol class="m-align-button flex justify-end ml-auto gap-x-1 !h-auto">
          <span
            v-if="credentialType === Constants.AGENT"
            class="flex items-center mr-2 bg-neutral-lightest py-2 pl-4 pr-4 rounded-full"
          >
            <MIcon name="info-circle" class="text-secondary-red mr-2" />
            {{
              t('credential_profile_based_communication') +
              ': ' +
              (isOptedAgentServerSecureCommunication ? t('enforced') : t('optional'))
            }}
          </span>
          <MButton variant="primary" class="!h-full" @click="create">
            {{ t('add_credential_profile') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:before-list>
      <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
        <MCol :size="12">
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-3 text-secondary-red">
              {{ t('bulk_update_error', { resource: tc(moduleName, bulkUpdateErrors.length) }) }}
            </span>
            <BulkUpdateErrorDrawer :module-name="moduleName" :errors="bulkUpdateErrors">
              <b
                class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                style="text-decoration: underline"
              >
                <span>{{ t('view_error_details') }}</span>
                <MIcon name="chevron-right" class="ml-1" />
              </b>
            </BulkUpdateErrorDrawer>
            <template #close-btn>
              <MIcon name="times" @click="bulkUpdateErrors = null" />
            </template>
          </MAlert>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t(item.id ? 'edit_credential_profile' : 'add_credential_profile') }}
    </template>
    <template v-slot:form-items="{ item: credentialProfile }">
      <AgentCredentialProfileForm :form-data="credentialProfile" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-if="allowBulkAction" v-slot:bulk-actions="slotData">
      <BulkActions
        :filter="filterType"
        v-bind="slotData"
        :type="'credential_profile'"
        @bulk-update-error="handleBulkUpdateErrors"
      />
    </template>
    <template v-slot:disabled="{ item }">
      <td>
        <MSwitch
          :disabled="item.archived"
          :checked="!item.disabled"
          size="small"
          class="mr-2"
          @change="($event) => toggleUpdateProfile(item.id, !$event)"
        />
      </td>
    </template>
    <template v-slot:description="{ item }">
      <td class="text-ellipsis">
        {{ item.description || '---' }}
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td>
        <span class="flex items-center">
          <MTooltip v-if="!item.archived && item.basicAuth">
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                :aria-label="t('copy')"
                class="small-icon-button"
                @mouseleave="copyBaseAuthorization = false"
                @click="copiedBaseAuthorization(item)"
              >
                <MIcon name="copy" size="lg" />
              </MButton>
            </template>
            {{ copyBaseAuthorization ? tc('copied') : tc('click_to_copy') }}
          </MTooltip>
          <MTooltip v-if="!item.archived">
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                :aria-label="t('edit')"
                class="small-icon-button"
                @click="edit"
              >
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <MTooltip v-if="item.archived">
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                :aria-label="t('restore')"
                class="small-icon-button"
                @click="restoreProfiles(item.id)"
              >
                <MIcon :id="`restore-${type}-${item.name}`" name="trash-undo-alt" size="lg" />
              </MButton>
            </template>
            {{ t('restore') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="!item.archived"
            only-icon
            size="lg"
            class="mx-2"
            :message="
              t('confirm_archive_item', {
                item: tc('credential_profile'),
              })
            "
            @confirm="remove"
          >
            <MTooltip>
              <template v-slot:trigger>
                <MIcon name="trash-alt" size="lg" />
              </template>
              {{ t('archive') }}
            </MTooltip>
          </FlotoDeleteBtn>
        </span>
      </td>
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { generateId } from '@/utils/id'
import {
  getCredentialProfileApi,
  deleteCredentialProfileApi,
  createCredentialProfileApi,
  updateCredentialProfileApi,
  toggleEnableCredentialProfileApi,
  restoreCredentialProfileApi,
  deleteSingleCredentialProfileApi,
} from '../../api/discovery-agents-api'
import BulkActions from './bulk-actions.vue'
import AgentCredentialProfileForm from './agent-credential-profile-drawer.vue'
import { keyEvents } from '@/utils/keyevents'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

defineOptions({ name: 'CredentialProfileList' })

const { t, tc } = useI18n()

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  selectable: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  isOptedAgentServerSecureCommunication: { type: Boolean, default: true },
  bulkDeleteFn: { type: Function, default: undefined },
  credentialType: { type: String, default: undefined },
  moduleName: { type: String, default: 'credential_profile' },
  type: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])

const filterOptions = [
  { text: tc('all'), key: 'all' },
  { text: `${tc('enabled')}`, key: 'enabled' },
  { text: `${tc('disabled')}`, key: 'disabled' },
  { text: `${tc('archived')}`, key: 'archived' },
]

const list = ref(null)
const searchTerm = ref('')
const filterType = ref(undefined)
const bulkUpdateErrors = ref(null)
const copyBaseAuthorization = ref(false)
const buttonRef = ref(null)

const tableColumns = [
  { name: `${tc('name')}`, key: 'name' },
  { name: `${tc('description')}`, key: 'description' },
  {
    name: `${tc('enabled')}`,
    key: 'disabled',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

const refresh = () => {
  list.value?.refresh()
}

const handleKeyDown = ($event) => {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

const restoreProfiles = (id) => {
  const arr = []
  arr.push(id)
  return restoreCredentialProfileApi(arr).then(refresh)
}

const toggleUpdateProfile = (id, disabled) => {
  return toggleEnableCredentialProfileApi(id, {
    disabled,
  }).then(refresh)
}

const handleFilterChange = (key, refreshList) => {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}

const getCredentialProfile = (limit, offset) => {
  const filters = {}
  if (searchTerm.value) {
    filters.name = searchTerm.value
  }
  return getCredentialProfileApi(
    {
      ...filters,
      ...(filterType.value
        ? {
            filterType: filterType.value,
          }
        : {}),
    },
    props.credentialType,
    limit,
    offset,
    filterType.value === 'archived' ? { archived: true } : {}
  )
}

const updateCredentialProfile = (data) => {
  return updateCredentialProfileApi(data)
}

const addCredentialProfile = (data) => {
  return createCredentialProfileApi(data, props.credentialType).then(refresh)
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const deleteCredentialProfile = ({ id }) => {
  const arr = []
  arr.push(id)
  if (props.credentialType === Constants.AGENT) {
    return deleteSingleCredentialProfileApi(id)
  } else {
    return deleteCredentialProfileApi(arr)
  }
}

const copiedBaseAuthorization = (item) => {
  copyToClipboard(item.basicAuth)
  copyBaseAuthorization.value = true
}

defineExpose({ refresh })
</script>
