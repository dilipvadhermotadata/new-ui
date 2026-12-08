<template>
  <FlotoCrudContainer
    ref="crudContainerRef"
    :fetch-fn="getWorkLogs"
    :update-fn="updateWorkLog"
    :scrollable="false"
    :create-fn="addWorkLog"
    :delete-fn="removeWorkLog"
    :default-item="defaultNote"
    :columns="tableColumns"
    :show-no-data="true"
    as-table
  >
    <template #add-controls="{ create }">
      <Component
        :is="stickySearch ? 'MAffix' : 'div'"
        v-if="!disabled"
        :offset-top="offsetTop"
        @change="searchAffixed = $event"
      >
        <div :class="{ 'pt-2': searchAffixed }">
          <MRow class="mb-2">
            <MCol class="flex items-center">
              <h6 class="px-1 font-semibold text-primary mb-0">
                {{ tc('note', 2) }}
              </h6>
            </MCol>
            <MCol class="m-align-button">
              <MTooltip placement="topLeft">
                <template #trigger>
                  <MButton
                    id="add-note-btn"
                    :aria-label="`${t('add_note')}`"
                    variant="neutral"
                    class="!flex !justify-center button-primary rounded !items-center !p-2"
                    @click="create"
                  >
                    <MIcon name="plus" size="lg" />
                  </MButton>
                </template>
                {{ t('add_note') }}
              </MTooltip>
            </MCol>
          </MRow>
        </div>
      </Component>
    </template>

    <template #form-header="{ item }">{{ t(item.id ? 'edit_note' : 'add_note') }}</template>
    <template #form-items="{ item: note }"><NoteForm :form-data="note" /></template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">{{
        t(item.id ? 'update' : 'add')
      }}</MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
    </template>

    <template #name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink :disabled="disabled" @click="edit">{{ item.name }}</FlotoAnchorLink>
      </td>
    </template>

    <template #createdBy="{ item }">
      <td class="text-ellipsis">
        <div class="flex items-center">
          <FlotoUserDrawer :user-id="item.createdBy" />
          <small class="text-neutral">{{ datetime(item.createdAt, undefined, true) }}</small>
        </div>
      </td>
    </template>

    <template #description="{ item }">
      <MTooltip :disabled="(item.description || '').length <= 20">
        <template #trigger>
          <td class="text-ellipsis">{{ item.description }}</td>
        </template>
        {{ item.description }}
      </MTooltip>
    </template>

    <template #actions="{ edit, remove }">
      <td>
        <span class="flex items-center">
          <MTooltip>
            <template #trigger>
              <MButton
                variant="transparent"
                class="small-icon-button"
                :aria-label="t('edit')"
                :disabled="disabled"
                @click="edit"
              >
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            :disabled="disabled"
            only-icon
            size="lg"
            class="ml-1"
            :message="t('confirm_remove_item', { item: tc('note') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import Moment from 'moment'
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import NoteForm from './note-form.vue'
import { getNoteApi, createNoteApi, updateNoteApi, deleteNoteApi } from './api'
import datetime from '@/filters/datetime'

defineOptions({ name: 'NoteContainer' })

const props = defineProps({
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  stickySearch: { type: Boolean, default: false },
  offsetTop: { type: Number, default: 0 },
})

const { t, tc } = useI18n()
const searchAffixed = ref(false)

const tableColumns = computed(() => {
  return [
    { name: `${tc('name')}`, key: 'name' },
    { name: `${t('created_by')}`, key: 'createdBy' },
    { name: `${t('description')}`, key: 'description' },
    ...(props.disabled ? [] : [{ name: tc('action', 2), key: 'actions', width: '5rem' }]),
  ]
})

const defaultNote = computed(() => ({}))

function getWorkLogs(limit, offset) {
  return getNoteApi(props.moduleName, props.resourceId, limit, offset)
}
function addWorkLog(data) {
  return createNoteApi(props.moduleName, props.resourceId, { ...data })
}
function updateWorkLog(data) {
  return updateNoteApi(props.moduleName, props.resourceId, data)
}
function removeWorkLog(data) {
  return deleteNoteApi(props.moduleName, props.resourceId, data)
}
function calculateTimeTaken(item) {
  if (item.timeRange) {
    if (item.timeRange.startTime && item.timeRange.endTime) {
      const diff = item.timeRange.endTime - item.timeRange.startTime
      const timeTaken = Math.ceil(Moment.duration(diff, 'milliseconds').asHours())
      return `${timeTaken} ${tc('hours', timeTaken)}`
    }
  }
  return 0
}
</script>
