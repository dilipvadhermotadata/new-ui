<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getChatFlow"
    :create-fn="addChatFlow"
    :update-fn="updateChatFlow"
    :delete-fn="deleteChatFlow"
    :columns="tableColumns"
    :use-padding="false"
  >
    <template v-slot:add-controls="{ create, refreshList, items }">
      <MRow class="mb-4 flex" :gutter="0">
        <MCol class="!flex items-center" :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @update:model-value="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
          <FlotoDropdownPicker
            :options="filterOptions"
            :model-value="filterType"
            class="mx-2"
            @update:model-value="handleFilterChange($event, refreshList)"
          >
            <template v-slot:trigger>
              <MButton
                id="all-btn"
                ref="buttonRef"
                tabindex="0"
                variant="neutral-lighter"
                class="pr-1 !flex items-center"
                @keydown="handleKeyDown"
              >
                {{ filterType ? t(filterType) : t('all') }}
                <MIcon name="filter" size="lg" />
              </MButton>
            </template>
          </FlotoDropdownPicker>
        </MCol>
        <MCol :size="6" class="justify-end !flex">
          <SettingsDrawer :items="items" />
          <MButton id="train-model-btn" class="mr-2 ml-2" variant="default" @click="trainModel">
            {{ t('train_model') }}
          </MButton>
          <ManageVariableDrawer />
          <MButton id="create-chat-flow-btn" class="mx-2" variant="primary" @click="create">
            {{
              t('create_module', {
                module: tc('chat_flow'),
              })
            }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        item.id
          ? t('edit_module', { module: tc('chat_flow') })
          : t('create_module', { module: tc('chat_flow') })
      }}
    </template>
    <template v-slot:form-items="{ item: chatFlow, resetForm }">
      <ChatFlowForm :form-data="chatFlow" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-save-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:name="{ item }">
      <td v-if="item.canEdit" class="text-ellipsis">
        <FlotoLink
          :to="
            getModuleRoute('it-infrastructure', 'aibot-chatflow-view', {
              params: { id: item.id },
            })
          "
          class="mr-2"
        >
          {{ item.name }}
        </FlotoLink>
      </td>
      <td v-else class="text-ellipsis">
        {{ item.name }}
      </td>
    </template>
    <template v-slot:description="{ item }">
      <td class="text-ellipsis">{{ item.description }}</td>
    </template>
    <template v-slot:enabled="{ item, update }">
      <td class="text-ellipsis">
        <MSwitch
          size="small"
          :checked="item.enabled"
          @change="update({ ...item, enabled: $event })"
        />
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <div class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" class="small-icon-button" @click="edit">
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="item.canDelete"
            only-icon
            size="lg"
            :message="t('confirm_delete_item', { item: tc('chat_flow') })"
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
import { useModules } from '@/composables/useModules'
import {
  getChatFlowApi,
  createChatFlowApi,
  updateChatFlowApi,
  deleteChatFlowApi,
  getTrainModelApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import ChatFlowForm from './chat-flow-form.vue'
import ManageVariableDrawer from '@/modules/it-infrastructure/components/manage-variable-drawer.vue'
import SettingsDrawer from '@/modules/it-infrastructure/components/settings-drawer.vue'
import { keyEvents } from '@/utils/keyevents'

defineOptions({ name: 'ChatFlowList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const buttonRef = ref(null)
const searchTerm = ref('')
const filterType = ref(undefined)

const filterOptions = [
  { text: t('all'), key: 'all' },
  {
    text: tc('virtual_agent'),
    key: 'virtual_agent',
  },
  { text: t('slack'), key: 'slack' },
  { text: t('teams'), key: 'teams' },
  { text: tc('telegram'), key: 'telegram' },
  {
    text: tc('facebook_messenger'),
    key: 'facebook_messenger',
  },
  {
    text: t('whatsapp'),
    key: 'whatsapp',
  },
  {
    text: t('viber'),
    key: 'viber',
  },
  {
    text: t('line'),
    key: 'line',
  },
  {
    text: t('google_chat'),
    key: 'google_chat',
  },
]

const tableColumns = [
  {
    name: t('name'),
    key: 'name',
    width: '150px',
    minWidth: '150px',
  },
  { name: t('description'), key: 'description' },
  {
    name: t('enabled'),
    key: 'enabled',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '150px',
    minWidth: '150px',
  },
]

function handleKeyDown($event) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

function getChatFlow(limit, offset) {
  const filter = {}
  if (searchTerm.value) {
    filter.name = searchTerm.value
  }
  if (filterType.value) {
    filter.filterType = filterType.value === 'virtual_agent' ? 'web' : filterType.value
  }
  return getChatFlowApi(filter, limit, offset)
}

function addChatFlow(data) {
  return createChatFlowApi(data)
}

function updateChatFlow(data) {
  return updateChatFlowApi(data)
}

function deleteChatFlow({ id }) {
  return deleteChatFlowApi(id)
}

function trainModel() {
  return getTrainModelApi()
}

function handleFilterChange(key, refreshList) {
  filterType.value = key === 'all' ? undefined : key
  refreshList()
}
</script>
