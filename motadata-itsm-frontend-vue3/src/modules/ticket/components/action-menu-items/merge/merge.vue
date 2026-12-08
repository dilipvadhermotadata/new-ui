<template>
  <FlotoDrawer :open="showDrawer" width="85%" @hide="hide">
    <template v-slot:title> {{ tc('merge_request', 2) }} </template>
    <MRow class="flex-1 h-full overflow-hidden">
      <MCol :size="4" class="flex flex-col h-full overflow-hidden">
        <div class="flex flex-col h-full overflow-hidden">
          <FlotoScrollView class="flex-1">
            <FlotoFormItem
              id="primary-note-input"
              v-model="primaryNote"
              class="font-italic"
              :label="`${t('primary_request_comment')}`"
            />
            <ul class="sortable-list">
              <li>
                <RequestItem :request="primary" :module-name="moduleName" is-primary />
                <TransitionGroup
                  name="slideRight"
                  tag="ul"
                  style="padding-left: 30px"
                  class="sortable-list-child"
                  mode="out-in"
                >
                  <li key="secondary-note" class="secondary-note-comment">
                    <FlotoFormItem
                      id="secondary-note-input"
                      v-model="secondaryNote"
                      :disabled="!secondary.length"
                      class="font-italic"
                      :label="`${tc('secondary_request_comment')}`"
                    />
                  </li>
                  <li v-for="request in secondary" :key="request.id" class="my-4">
                    <RequestItem :module-name="moduleName" :request="request">
                      <template v-slot:actions>
                        <MTooltip v-if="!defautlPrimary">
                          <template v-slot:trigger>
                            <MButton
                              id="make-primary-btn"
                              size="small"
                              outline
                              @click="makePrimary(request)"
                            >
                              P
                            </MButton>
                          </template>
                          {{ t('make_primary') }}
                        </MTooltip>
                        <MButton
                          id="cancel-btn"
                          size="small"
                          outline
                          @click="removeSecondary(request)"
                        >
                          <MIcon name="times" />
                        </MButton>
                      </template>
                    </RequestItem>
                  </li>
                </TransitionGroup>
              </li>
            </ul>
          </FlotoScrollView>
        </div>
      </MCol>
      <MCol :size="8" class="left-shadow-only overflow-hidden">
        <MRow class="flex flex-1 h-full">
          <MCol class="flex flex-1 flex-col overflow-hidden">
            <TicketSelectionList
              ref="allRequestsList"
              :module-name="Constants.REQUEST"
              searchable
              selectable
              :exclude-items-by-id="excludeItemsById"
              :fetch-fn="getRemainingRequests"
              skip-init
              @selection-change="selectedTicketsToMarkAsSecondary = $event"
            >
              <template v-slot="{ selectedItemIds: requestsToAddAsSecondary, reset }">
                <div v-if="requestsToAddAsSecondary.length" class="text-left mt-2 mb-2">
                  <MButton
                    id="add-to-secondary-btn"
                    variant="default"
                    size="small"
                    @click="addItemsToSecondary(reset)"
                  >
                    {{ t('add_to_secondary') }}
                  </MButton>
                </div>
              </template>
            </TicketSelectionList>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <template v-slot:actions>
      <MButton
        id="merge-btn"
        class="!mr-2"
        :disabled="secondary.length <= 0"
        :loading="processing"
        @click="handleMergeRequests"
      >
        {{ t('merge') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
  <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@/data/search'
import { searchTicketsApi, mergeRequestApi } from '../../../ticket-api'
import RequestItem from './request-item.vue'
import Constants from '@/constants'
import TicketSelectionList from '@/components/item-selection-list/ticket-list.vue'
import NoteRules from '@/components/note-rules/note-rules.vue'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { handleCheckRequiredNoteQualified } from '../../../helpers/check-required-note-field'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({
  name: 'Merge',
})

// Props
const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  moduleName: { type: String, required: true },
  defautlPrimary: { type: Object, default: undefined },
})

// Emits
const emit = defineEmits(['trigger', 'done', 'bulk-update-error'])

// I18n
const { t, tc } = useI18n()

// Composables
const customRulesComputed = useCustomRulesComputed()
const preferenceComputed = usePreferenceComputed()

// Data
const showDrawer = ref(false)
const processing = ref(false)
const primary = ref({})
const primaryNote = ref('')
const secondary = ref([])
const secondaryNote = ref('')
const selectedTicketsToMarkAsSecondary = ref([])
const selectedItems = ref([])
const pendingMergeNote = ref(false)
const mergeNoteData = ref(null)

// Computed
const excludeItemsById = computed(() => {
  return [...secondary.value.map((i) => i.id), primary.value.id]
})

const shouldRequireNote = computed(() => {
  if (!secondary.value.length) {
    return false
  }

  const noteRequiredFields = customRulesComputed.getFields(props.moduleName) || []
  if (!noteRequiredFields.length) {
    return false
  }

  // Check if statusId is in the required note fields
  if (noteRequiredFields.indexOf('statusId') === -1) {
    return false
  }

  const getSingleTenantPrefrence = preferenceComputed.getSingleTenantPrefrence
  // getSingleTenantPrefrence is a ref containing a function when extracted via storeToRefs
  const getterFn =
    typeof getSingleTenantPrefrence === 'function'
      ? getSingleTenantPrefrence
      : getSingleTenantPrefrence?.value
  const mergeRequestStatusId = getterFn?.('mergeRequestStatusId')
  if (!mergeRequestStatusId) {
    return false
  }

  const qualifiedRequiredNoteFields = CloneDeep(
    customRulesComputed.getQualifiedFields(props.moduleName) || {}
  )
  // Check if mergeRequestStatusId qualifies for required note
  const change = { statusId: mergeRequestStatusId }

  return handleCheckRequiredNoteQualified(
    change,
    noteRequiredFields,
    qualifiedRequiredNoteFields,
    props.moduleName
  )
})

// Methods
const getSelectedItems = () => {
  const criterias = transformSearchCriteriasForServer(props.moduleName, [])
  if (props.selectedItemIds.length) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'in' },
      paramName: 'id',
      value: props.selectedItemIds,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  return searchTicketsApi(Constants.REQUEST, criterias, props.selectedItemIds.length, 0).then(
    (data) => {
      selectedItems.value = data.items
      resetToDefault()
      showDrawer.value = true
    }
  )
}

const setPrimaryNote = () => {
  primaryNote.value = `Request ${secondary.value.map(({ name }) => name).join(', ')} ${
    secondary.value.length > 1 ? 'are' : 'is'
  } merged with this request`
}

const setSecondaryNote = () => {
  secondaryNote.value = `This request is merged with ${primary.value.name} request`
}

const triggerAction = () => {
  emit('trigger')
  getSelectedItems()
}

const getRemainingRequests = (_, search, limit, offset) => {
  return searchTicketsApi(Constants.REQUEST, search, limit, offset)
}

const addItemsToSecondary = (refreshList) => {
  secondary.value = Object.freeze([...secondary.value, ...selectedTicketsToMarkAsSecondary.value])
  setPrimaryNote()
  setTimeout(() => {
    selectedTicketsToMarkAsSecondary.value = []
    refreshList()
  }, 0)
}

const resetToDefault = () => {
  processing.value = false
  primary.value = props.defautlPrimary ? props.defautlPrimary : selectedItems.value[0]
  primaryNote.value = ''
  secondary.value = props.defautlPrimary
    ? selectedItems.value.slice(0)
    : selectedItems.value.slice(1)
  secondaryNote.value = ''
  selectedTicketsToMarkAsSecondary.value = []
  pendingMergeNote.value = false
  mergeNoteData.value = null
  setPrimaryNote()
  setSecondaryNote()
}

const hide = () => {
  resetToDefault()
  showDrawer.value = false
  pendingMergeNote.value = false
  noteDrawer.value?.closeForm()
}

const makePrimary = (item) => {
  secondary.value = Object.freeze([
    primary.value,
    ...secondary.value.filter((i) => i.id !== item.id),
  ])
  primary.value = Object.freeze(item)
  setPrimaryNote()
  setSecondaryNote()
}

const removeSecondary = (item) => {
  secondary.value = Object.freeze(secondary.value.filter((i) => i.id !== item.id))
  setTimeout(() => {
    // Refresh the list if ref exists
    if (allRequestsList.value) {
      allRequestsList.value.refresh()
    }
  }, 0)
  setPrimaryNote()
}

const handleMergeRequests = () => {
  // Check if note rule is violated (required note rule)
  if (shouldRequireNote.value && !mergeNoteData.value) {
    // Open note drawer when note rule is violated
    pendingMergeNote.value = true
    noteDrawer.value.openForm()
    return
  }

  // If note is already stored locally or not required, proceed with merge
  executeMerge()
}

const handleNoteAdded = (noteData) => {
  if (!pendingMergeNote.value) {
    return
  }

  // Store note data locally for merge API payload
  mergeNoteData.value = noteData

  // Close note drawer
  pendingMergeNote.value = false
  noteDrawer.value.closeForm()

  // Proceed with merge after note is added
  // executeMerge();
}

const executeMerge = () => {
  processing.value = true
  return mergeRequestApi(
    primary.value.id,
    secondary.value.map(({ id }) => id),
    primaryNote.value,
    secondaryNote.value,
    mergeNoteData.value // Pass note data to merge API payload if stored locally
  )
    .then((data) => {
      if (data.failed && data.failed.length) {
        const knownTickets = [primary.value, ...secondary.value]
        const enriched = data.failed.map((f) => {
          const ticket = knownTickets.find((t) => t && t.id === f.id)
          return ticket ? { ...f, subject: ticket.subject, name: ticket.name } : f
        })
        emit('bulk-update-error', enriched)
      }
      showDrawer.value = false
      pendingMergeNote.value = false
      mergeNoteData.value = null // Clear note data after successful merge
      noteDrawer.value?.closeForm()
      emit('done')
    })
    .finally(() => (processing.value = false))
}
defineExpose({
  open: () => {
    // Prepare data and then open to avoid undefined request errors
    getSelectedItems()
  },
})

// Template refs
const allRequestsList = ref(null)
const noteDrawer = ref(null)
</script>

<style scoped>
.secondary-note-comment::before {
  border-top-color: transparent !important;
}
</style>
