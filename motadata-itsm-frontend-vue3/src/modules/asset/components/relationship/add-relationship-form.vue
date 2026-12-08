<template>
  <FlotoDrawerForm :open="open" @submit="handleSubmit" @cancel="handleCancel">
    <template v-slot:header>
      {{ t('add_relationship_to_name', { name: resource.name }) }}
    </template>

    <MRow>
      <MCol v-if="moduleName === Constants.CMDB" :size="12">
        <FlotoFormItem
          id="suggested-relationship-picker"
          :label="`${tc('suggested_relationship')}`"
          v-model="formData.suggestedRelationship"
        >
          <FlotoDropdownPicker
            v-model="formData.suggestedRelationship"
            as-input
            :options="suggestedRelationshipOptios"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="relationship-type-radio"
          :label="tc('relationship_type')"
          rules="required"
          v-model="formData.relationshipType"
        >
          <MRadioGroup
            v-model="formData.relationshipType"
            as-button
            :options="relationshipTypeOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="relation-picker"
          :label="tc('relation')"
          rules="required"
          v-model="formData.relationId"
        >
          <FlotoDropdownPicker
            v-model="formData.relationId"
            searchable
            as-input
            :options="relationOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="target-type-picker"
          :label="tc('target_type')"
          rules="required"
          v-model="formData.destinationModel"
        >
          <FlotoDropdownPicker
            v-model="formData.destinationModel"
            searchable
            as-input
            :options="targetTypeOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>

    <!-- <MDivider class="my-1" /> -->

    <MRow class="min-h-0 flex-1" :gutter="0">
      <MCol
        :size="12"
        class="flex"
        :class="{
          '-mx': ['technician', 'requester'].indexOf(formData.destinationModel) === -1,
        }"
      >
        <UserList
          v-if="['technician', 'requester'].indexOf(formData.destinationModel) >= 0"
          :key="`${renderCount}-${formData.destinationModel}`"
          :type="formData.destinationModel"
          selectable
          searchable
          :exclude-items-by-id="uniqFn(excludedIdsByModuleName)"
          :hidden-columns="userHiddenColumns"
          @selection-change="handleTargetSelection"
        />
        <AssetList
          v-else-if="
            [
              Constants.ASSET_HARDWARE,
              Constants.ASSET_SOFTWARE,
              Constants.ASSET_NON_IT,
              Constants.ASSET_CONSUMABLE,
              Constants.CMDB,
            ].indexOf(formData.destinationModel) >= 0
          "
          ref="assetListRef"
          :key="`${renderCount}-${formData.destinationModel}-${
            formData.suggestedRelationship || '-'
          }`"
          :search-bar-props="{
            availableCiType: availableCIFields,
          }"
          :module-name="formData.destinationModel"
          selectable
          searchable
          :immediate="false"
          :exclude-items-by-id="uniqFn(excludedIdsByModuleName)"
          :hidden-columns="assetHiddenColumns"
          :fetch-fn="fetchAssetFn"
          @selection-change="handleTargetSelection"
        />
        <UserGroupList
          v-else-if="['user_group'].indexOf(formData.destinationModel) >= 0"
          :key="renderCount"
          type="technician"
          :exclude-items-by-id="uniqFn(excludedIdsByModuleName)"
          selectable
          @selection-change="handleTargetSelection"
        />
        <DepartmentList
          v-else-if="[Constants.DEPARTMENT].indexOf(formData.destinationModel) >= 0"
          :key="`${renderCount}-department`"
          selectable
          :exclude-items-by-id="uniq(excludedIdsByModuleName)"
          @selection-change="handleTargetSelection"
        />
      </MCol>
    </MRow>

    <template v-slot:actions="{ submit, hide }">
      <MRow>
        <MCol :size="12" class="text-right">
          <MButton id="add-btn" :loading="processing" @click="submit">{{ tc('add') }}</MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ tc('cancel') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, inject, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import Constants from '@/constants'
import UserList from '@/components/item-selection-list/user-list.vue'
import UserGroupList from '@/components/item-selection-list/user-group-list.vue'
import AssetList from '@/components/item-selection-list/asset-list.vue'
import DepartmentList from '@/components/item-selection-list/department-list.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import uniq from 'lodash/uniq'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { flattenRecursive } from '@data/recursive'
import { getSuggestedRelationshipApi, searchAssetsApi } from '../../asset-api'
import { buildRelationalQualificationStructure } from '@data/qualification'

defineOptions({ name: 'AddRelationForm' })

const props = defineProps({
  createFn: { type: Function, required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, default: undefined },
  excludedIdsMap: { type: Object, required: true },
})

const emit = defineEmits(['hide', 'target-type-changed'])
const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

const AssetRelationshipContext = inject('AssetRelationshipContext', { relationshipTypes: [] })

const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const { ciTypes } = useCiTypeComputed()

const open = ref(true)
const suggestedRelationshipOptios = ref([])
const processing = ref(false)
const renderCount = ref(0)
const assetHiddenColumns = [
  'impactId',
  'version',
  'swTypeId',
  'hostName',
  'ipAddress',
  'assignedUserIds',
  'managedByGroupId',
  'managedById',
]
const userHiddenColumns = ['department', 'location']
const relationshipTypeOptions = computed(() => [
  { value: 'direct', text: tc('direct') },
  { value: 'inverse', text: tc('inverse') },
])

const formData = ref({
  relationshipType: 'direct',
  relationId: null,
  destinationModel: null,
  destinationId: undefined,
  suggestedRelationship: null,
  selectedCiType: null,
})

const flatternCIType = computed(() => flattenRecursive(ciTypes.value))

const qualificationCiTypeIds = computed(() => {
  return formData.value.suggestedRelationship &&
    formData.value.selectedCiType &&
    formData.value.destinationModel === Constants.CMDB
    ? [formData.value.selectedCiType.destinationTypeId]
    : undefined
})

const availableCIFields = computed(() => {
  if (
    formData.value.suggestedRelationship &&
    formData.value.selectedCiType &&
    formData.value.destinationModel === Constants.CMDB
  ) {
    const found = (flatternCIType.value || []).find(
      (i) => i.id === formData.value.selectedCiType.destinationTypeId
    )
    return found ? [found.systemName] : undefined
  }
  return undefined
})

const hasCmdbModule = computed(() => {
  const mods = Array.isArray(availableModules?.value)
    ? availableModules.value
    : availableModules || []
  return mods.indexOf(Constants.CMDB) >= 0
})
const hasAssetModule = computed(() => {
  const mods = Array.isArray(availableModules?.value)
    ? availableModules.value
    : availableModules || []
  return mods.indexOf(Constants.ASSET) >= 0
})

const excludedIdsByModuleName = computed(() => {
  if (['technician', 'requester'].indexOf(formData.value.destinationModel) >= 0) {
    return props.excludedIdsMap[Constants.USER]
  }
  return props.excludedIdsMap[formData.value.destinationModel]
})

const targetTypeOptions = computed(() => {
  const options = []
  if (hasAssetModule.value) {
    options.push(
      { key: Constants.ASSET_HARDWARE, text: tc('asset_hardware') },
      { key: Constants.ASSET_SOFTWARE, text: tc('asset_software') },
      { key: Constants.ASSET_NON_IT, text: tc('asset_non_it') },
      { key: Constants.ASSET_CONSUMABLE, text: tc('asset_consumable') }
    )
  }
  if (hasCmdbModule.value) {
    options.push({ key: Constants.CMDB, text: tc('ci') })
  }
  options.push(
    { key: Constants.DEPARTMENT, text: tc('department') },
    { key: 'technician', text: tc('technician') },
    { key: 'requester', text: tc('requester') },
    { key: 'user_group', text: `${t('user_group')}` }
  )
  return options
})

const relationOptions = computed(() => {
  const type = formData.value.relationshipType
  const options = AssetRelationshipContext.relationshipTypes || []
  const prop = type === 'inverse' ? 'inverseName' : 'directName'
  return options.map((o) => ({ key: o.id, text: o[prop] }))
})

const relationshipTypesMap = computed(() => {
  const relationshipTypes = AssetRelationshipContext.relationshipTypes || []
  if (!Array.isArray(relationshipTypes)) return {}
  return relationshipTypes.reduce((map, type) => {
    if (type && type.id !== undefined) map[type.id] = type
    return map
  }, {})
})

watch(
  () => formData.value.destinationModel,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      emit('target-type-changed', newValue)
      formData.value = { ...formData.value, destinationId: undefined }
    }
  }
)

watch(
  () => formData.value.suggestedRelationship,
  (newValue, oldValue) => {
    const selectedOption = (suggestedRelationshipOptios.value || []).find((d) => d.key === newValue)
    if (!selectedOption) return
    formData.value = {
      ...formData.value,
      relationshipType: selectedOption.inverse ? 'inverse' : 'direct',
      relationId: selectedOption.relationTypeId,
      destinationModel: Constants.CMDB,
      selectedCiType: selectedOption,
    }
  }
)

watch(
  excludedIdsByModuleName,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      renderCount.value = renderCount.value + 1
    }
  },
  { immediate: true }
)

onMounted(() => {
  if (props.moduleName === Constants.CMDB) {
    getSuggestedRelations()
  }
})

const fetchAssetFn = (moduleName, criterias, limit, offset, sortedColumn) => {
  const qualifications = criterias
  if (qualificationCiTypeIds.value) {
    const q = buildRelationalQualificationStructure(
      'ciTypeId',
      'in',
      qualificationCiTypeIds.value,
      'long',
      'variable'
    )
    criterias.quals.push(q)
  }
  return searchAssetsApi(moduleName, qualifications, limit, offset)
}

const getSuggestedRelations = () => {
  return getSuggestedRelationshipApi(props.resource.assetTypeId).then((data) => {
    const options = data.map((o) => ({ ...o, text: prepareSuggestedRelationshipKey(o), key: o.id }))
    suggestedRelationshipOptios.value = [...options]
  })
}

const prepareSuggestedRelationshipKey = (data) => {
  const selectedCiType = flatternCIType.value.find((ci) => ci.id === data.destinationTypeId)
  if (!selectedCiType || !relationshipTypesMap.value[data.relationTypeId]) return ''
  const relationType = relationshipTypesMap.value[data.relationTypeId]
  const relationName = relationType[data.inverse ? 'inverseName' : 'directName']
  if (!relationName) return ''
  return `${relationName} ${selectedCiType.name}`
}

const handleTargetSelection = ($event) => {
  formData.value = { ...formData.value, destinationId: $event.map((i) => i.id) }
}

const handleSubmit = () => {
  // Deselecting the last row leaves an empty array, which is truthy.
  if (!formData.value.destinationId?.length) {
    errorNotification({ message: t('error'), description: tc('target_required') })
    return
  }
  processing.value = true
  props
    .createFn(formData.value)
    .then(() => {
      open.value = false
      setTimeout(() => emit('hide'), 400)
    })
    .finally(() => (processing.value = false))
}

const handleCancel = () => {
  open.value = false
  setTimeout(() => emit('hide'), 400)
}

// expose for template
const uniqFn = uniq
</script>
