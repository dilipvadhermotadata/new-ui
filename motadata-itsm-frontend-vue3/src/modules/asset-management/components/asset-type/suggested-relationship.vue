<template>
  <div class="flex flex-col flex-1 w-full suggested-relationship" :class="{ fullScreen }">
    <div class="flex justify-end">
      <MPopover
        ref="mPopoverRef"
        destroy-tooltip-on-hide
        trigger="click"
        :overlay-style="{ width: '300px' }"
      >
        <template v-slot:trigger>
          <MButton
            variant="neutral-lighter"
            class="text-neutral mx-2"
            :shadow="false"
            shape="circle"
          >
            <MTooltip>
              <template v-slot:trigger>
                <MIcon name="filter" />
              </template>
              {{ tc('filter', 2) }}
            </MTooltip>
          </MButton>
        </template>
        <template #content>
          <FlotoForm @submit="handleFilterRelationship">
            <MRow>
              <MCol :size="12">
                <FlotoFormItem
                  id="relationship-type-radio"
                  :label="tc('relationship_type')"
                  rules="required"
                  v-model="filterData.relationshipType"
                >
                  <MRadioGroup
                    v-model="filterData.relationshipType"
                    as-button
                    :options="relationshipTypeOptions"
                  />
                </FlotoFormItem>
              </MCol>
              <MCol class="-mt-3 mb-4" :span="18">
                <FlotoFormItem
                  id="relation-picker"
                  :label="tc('relation')"
                  rules="required"
                  v-model="filterData.relationTypeId"
                >
                  <FlotoDropdownPicker
                    v-model="filterData.relationTypeId"
                    searchable
                    as-input
                    :options="relationOptions"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <template v-slot:submit>
              <div class="flex justify-end">
                <MButton type="submit" :loading="loading" class="mx-1">
                  {{ t('submit') }}
                </MButton>
                <MButton variant="default" @click="resetFilter">
                  {{ tc('clear_filter', 2) }}
                </MButton>
              </div>
            </template>
          </FlotoForm>
        </template>
      </MPopover>
      <MButton
        variant="primary"
        :shadow="false"
        class="mx-2 !flex items-center"
        @click="fullScreen = !fullScreen"
      >
        <MIcon name="expand-arrows" />
      </MButton>
      <MButton
        variant="primary"
        :shadow="false"
        class="mx-2"
        @click="showAddRelationshipForm = true"
      >
        {{ t('add_relationship') }}
      </MButton>
      <AddSuggestedRelationForm
        v-if="showAddRelationshipForm"
        :relationship-types="relationshipTypes"
        :create-fn="createRelationship"
        :resource="source"
        :default-form-data="defaultFormData"
        @hide="closeAddRelationshipForm"
      />
    </div>
    <SuggestedRelationshipGraph
      :relationships="relationships"
      :relationship-types="relationshipTypes"
      :source="source"
      @delete="deleteRelationship"
      @edit="editRelationship"
    />
    <FlotoConfirmModal
      v-if="Boolean(deletionData)"
      :open="Boolean(deletionData)"
      :processing="loading"
      @cancel="deletionData = null"
      @confirm="handleDeleteSuggestedRelationship"
    >
      <template v-slot:icon>
        <slot name="icon">
          <MIcon
            name="exclamation-circle"
            class="w-full text-secondary-orange justify-center flex"
            size="3x"
          />
        </slot>
      </template>
      <template v-slot:message>
        <div class="flex-wrap min-w-0 min-h-0">
          {{
            t('confirm_delete_item', {
              resource: tc('relationship'),
            })
          }}
        </div>
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  createSuggestedRelaionshipApi,
  updateSuggestedRelaionshipApi,
  getSuggestedRelationshipApi,
  deleteSuggestedRelaionshipApi,
} from '@/modules/asset/asset-api'
import SuggestedRelationshipGraph from './suggested-relationship-graph.vue'
import AddSuggestedRelationForm from './add-suggested-relationship-form.vue'
import { useCiTypeMethods } from '@/state/ci-type/helpers'

defineOptions({ name: 'SuggestedRelationship' })

const { t, tc, __tc } = useI18n()
const { fetchCiTypes } = useCiTypeMethods()

const props = defineProps({
  ciId: { type: Number, default: undefined },
  source: { type: Object, default: undefined },
  relationshipTypes: {
    type: Array,
    default() {
      return []
    },
  },
})

const relationshipTypeOptions = [
  { value: 'direct', text: __tc('direct') },
  { value: 'inverse', text: __tc('inverse') },
]

const relationships = ref([])
const fullScreen = ref(false)
const showAddRelationshipForm = ref(false)
const deletionData = ref(undefined)
const loading = ref(false)
const defaultFormData = ref({
  relationshipType: 'direct',
})
const filterData = ref({
  relationshipType: 'direct',
})
const mPopoverRef = ref(null)

const filterOptions = computed(() => {
  return props.relationshipTypes.map((item) => {
    return {
      key: item.id,
      text: item.directName,
    }
  })
})

const relationOptions = computed(() => {
  const type = filterData.value.relationshipType
  const options = props.relationshipTypes
  const prop = type === 'inverse' ? 'inverseName' : 'directName'
  return options.map((o) => ({ key: o.id, text: o[prop] }))
})

function closeAddRelationshipForm() {
  defaultFormData.value = {
    relationshipType: 'direct',
  }
  showAddRelationshipForm.value = false
}

function editRelationship(data) {
  if (data.relationId && data.refId === data.mainSourceId) {
    defaultFormData.value = {
      relationId: data.relationId,
      relationTypeId: data.relationTypeId,
      relationshipType: data.inverse ? 'inverse' : 'direct',
      destinationTypeId: data.destinationTypeId,
    }
    showAddRelationshipForm.value = true
  }
}

function closePopover() {
  filterData.value = {
    relationshipType: 'direct',
  }
  mPopoverRef.value && mPopoverRef.value.hide()
}

function resetFilter() {
  fetchSuggestedRelationship()
  closePopover()
}

function handleDeleteSuggestedRelationship() {
  return deleteSuggestedRelaionshipApi(deletionData.value.relationId).then(() => {
    fetchSuggestedRelationship()
  })
}

function handleFilterRelationship() {
  fetchSuggestedRelationship(filterData.value)
}

function fetchSuggestedRelationship(qualifications = {}) {
  loading.value = true
  return getSuggestedRelationshipApi(props.ciId, qualifications)
    .then((data) => {
      relationships.value = [...data]
    })
    .finally(() => {
      loading.value = false
      closePopover()
    })
}

function deleteRelationship(data) {
  deletionData.value = data
}

function createRelationship(data) {
  const createRelationshipData = {
    ...data,
    inverse: data.relationshipType === 'inverse',
    refId: props.source.id,
  }

  const apiCall = data.relationId
    ? updateSuggestedRelaionshipApi(data.relationId, createRelationshipData)
    : createSuggestedRelaionshipApi(createRelationshipData)

  return apiCall.then(() => fetchSuggestedRelationship())
}

onMounted(() => {
  fetchSuggestedRelationship()
  fetchCiTypes()
})
</script>

<style lang="less" scoped>
.suggested-relationship {
  &.fullScreen {
    position: fixed;
    top: 58px;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 100;
    padding: 20px;
    background: white;
  }
}
</style>
