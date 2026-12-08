<template>
  <span v-if="addRelationOptions.length && !disabled" class="add-relation-action">
    <FlotoDropdownPicker
      ref="typeDropdown"
      :options="menuOptions"
      @selected="handleMenuSelected"
      @hide="resetMode"
    >
      <template #trigger="{ toggle, isOpen }">
        <slot name="trigger" :toggle="toggle" :is-open="isOpen">
          <SplitButton
            :open="isOpen"
            :caret-label="tc('add_relation', 2)"
            @click="toggle"
            @toggle="toggle"
          >
            {{ tc('add_relation', 2) }}
          </SplitButton>
        </slot>
      </template>
    </FlotoDropdownPicker>

    <FlotoDrawer :open="showDrawer" width="65%" @hide="hideDrawer">
      <template #title>
        {{ tc('add_relation', 2) }}
      </template>
      <component
        :is="selectionComponent"
        v-if="selectedType"
        selectable
        :module-name="selectedType"
        :source-module-name="subModuleName || moduleName"
        :searchable="true"
        :fetch-fn="fetchEligableRelations"
        :is-consumable-asset-supported="[constants.CONTRACT].includes(moduleName)"
        :skip-init="selectedType === (subModuleName || moduleName)"
        @selection-change="selectedItems = $event"
        @asset-sub-module-change="selectedAssetSubModuleName = $event"
      />
      <template #actions="{ hide }">
        <MButton
          :disabled="selectedItems.length === 0"
          class="!mx-1"
          :loading="processing"
          variant="primary"
          @click="handleAddRelations"
        >
          {{ tc('add_relation', 2) }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>

    <FlotoDrawerForm
      :open="showCreateDrawer"
      :width="selectedType === constants.SERVICE_CATALOG ? '90%' : '65%'"
      @cancel="hideDrawer"
      @submit="handleCreateAndRelate"
    >
      <template #header>
        {{
          selectedType
            ? t('create_type', { type: tc(selectedType === constants.CMDB ? 'ci' : selectedType) })
            : t('create')
        }}
      </template>
      <component
        :is="selectedType !== constants.SERVICE_CATALOG ? FormRulesProvider : 'div'"
        :key="selectedType"
        :class="selectedType === constants.SERVICE_CATALOG ? 'flex flex-1 min-w-0 min-h-0' : ''"
        :module-name="selectedType"
      >
        <component
          :is="formComponent"
          v-if="selectedType"
          :value="creatingResource"
          :model-value="creatingResource"
          :module-name="selectedType"
          :processing="processing"
          :with-submit="false"
          :disabled="selectedType === constants.SERVICE_CATALOG"
          @update:value="creatingResource = $event"
          @change="creatingResource = $event"
          @submit="handleCreateAndRelate"
        />
      </component>
      <template #actions="{ hide, submit }">
        <MButton
          :disabled="selectedType === constants.SERVICE_CATALOG && !creatingResource.serviceId"
          class="!mx-1"
          variant="primary"
          :loading="processing"
          @click="submit"
        >
          {{ t('create') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </span>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import invert from 'lodash/invert'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useRelationTypes } from '@/composables/useRelationTypes'
import SplitButton from '@/components/split-button/split-button.vue'
import TicketSelectionList from '@/components/item-selection-list/ticket-list.vue'
import KnowledgeSelectionList from '@/components/item-selection-list/knowledge-list.vue'
import ContractSelectionList from '@/components/item-selection-list/contract-list.vue'
import PurchaseSelectionList from '@/components/item-selection-list/purchase-list.vue'
import ProjectSelectionList from '@/components/item-selection-list/project-list.vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import AssetSelectionContainer from './asset-selection-container.vue'
import TicketForm from '@/modules/ticket/components/ticket-form.vue'
import ServiceCatalogForm from '@/modules/service-catalog/views/service-catalog-form.vue'
import AssetForm from '@/modules/asset/components/asset-form.vue'
import PurchaseForm from '@/modules/purchase/components/purchase-form.vue'
import KnowledgeForm from '@/modules/knowledge/components/knowledge-form.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import { getAssetTypeRestFromModule } from '@/modules/asset/helpers/asset-type'
import { getEligableRelationApi, bulkAddRelationApi, createAndRelateApi } from './relation-api'
import { transformTicketForList } from '@/data/ticket'
import { transformAssetForList } from '@/data/asset'
import { transformKnowledge } from '@/data/knowledge'
import { transformContract } from '@/data/contract'
import { transformPurchaseForList } from '@data/purchase'
import { transformProjectForList } from '@data/project'

// The whole "link an existing record" flow — type dropdown, selection drawer and
// submit — as one unit, so any surface can offer it. The detail header uses it
// directly rather than driving the Relations tab's copy, which required opening
// that tab just to reach a control.
defineOptions({
  name: 'AddRelationAction',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
  resourceId: { type: [String, Number], required: true },
  allowedModules: { type: Array, default: () => [] },
  excludedModules: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['added'])

const { t, tc } = useI18n()

const { addRelationOptions, createRelationOptions } = useRelationTypes({
  moduleName: computed(() => props.moduleName),
  subModuleName: computed(() => props.subModuleName),
  allowedModules: computed(() => props.allowedModules),
  excludedModules: computed(() => props.excludedModules),
})

const typeDropdown = ref(null)
const showDrawer = ref(false)
const showCreateDrawer = ref(false)
const selectedType = ref(null)
const selectedItems = ref([])
const selectedAssetSubModuleName = ref(null)
const creatingResource = ref({})
const processing = ref(false)

const SELECTION_COMPONENTS = {
  [constants.REQUEST]: TicketSelectionList,
  [constants.PROBLEM]: TicketSelectionList,
  [constants.CHANGE]: TicketSelectionList,
  [constants.RELEASE]: TicketSelectionList,
  [constants.KNOWLEDGE]: KnowledgeSelectionList,
  [constants.ASSET]: AssetSelectionContainer,
  [constants.CMDB]: AssetSelectionList,
  [constants.CONTRACT]: ContractSelectionList,
  [constants.PURCHASE]: PurchaseSelectionList,
  [constants.PROJECT]: ProjectSelectionList,
}

const selectionComponent = computed(() => SELECTION_COMPONENTS[selectedType.value] || 'template')

const FORM_COMPONENTS = {
  [constants.REQUEST]: TicketForm,
  [constants.PROBLEM]: TicketForm,
  [constants.CHANGE]: TicketForm,
  [constants.RELEASE]: TicketForm,
  [constants.SERVICE_CATALOG]: ServiceCatalogForm,
  [constants.KNOWLEDGE]: KnowledgeForm,
  [constants.ASSET]: AssetForm,
  [constants.CMDB]: AssetForm,
  [constants.PURCHASE]: PurchaseForm,
}

const formComponent = computed(() => FORM_COMPONENTS[selectedType.value] || 'template')

const assetSubmoduleNameMap = invert(getAssetTypeRestFromModule)

const handleCreateAndRelate = async () => {
  if (processing.value) return
  const targetModule =
    selectedType.value === constants.ASSET
      ? assetSubmoduleNameMap[creatingResource.value.type]
      : selectedType.value
  processing.value = true
  try {
    await createAndRelateApi(
      props.subModuleName || props.moduleName,
      props.resourceId,
      {
        ...creatingResource.value,
        ...(targetModule === constants.SERVICE_CATALOG ? { serviceId: undefined } : {}),
        moduleName: targetModule,
      },
      targetModule === constants.SERVICE_CATALOG ? creatingResource.value.serviceId : undefined
    )
    emit('added', selectedType.value)
    hideDrawer()
  } finally {
    setTimeout(() => {
      processing.value = false
    }, 250)
  }
}

const transformFn = (moduleName) => {
  if ([constants.REQUEST, constants.PROBLEM].includes(moduleName)) return transformTicketForList
  if (moduleName === constants.KNOWLEDGE) return transformKnowledge
  if (moduleName === constants.ASSET) return transformAssetForList
  if (moduleName === constants.CMDB) return transformAssetForList
  if (moduleName === constants.CONTRACT) return transformContract
  if (moduleName === constants.PURCHASE) return transformPurchaseForList
  if (moduleName === constants.PROJECT) return transformProjectForList
  return (e) => e
}

const fetchEligableRelations = async (targetModuleName, criterias, limit, offset) => {
  const data = await getEligableRelationApi(
    { moduleName: props.subModuleName || props.moduleName, id: props.resourceId },
    targetModuleName,
    criterias,
    limit,
    offset
  )
  return { ...data, items: data.items.map(transformFn(targetModuleName)) }
}

// Two-step menu, matching the reference: the first level asks whether you are
// attaching something that already exists or authoring it here, and only then
// which module. Collapsing both into one flat list of modules loses that
// distinction — they lead to entirely different drawers.
const MODE_LINK = 'link'
const MODE_CREATE = 'create'
const mode = ref(null)

// A mode with no modules behind it is dropped, as the Relations tab hides its
// own Create And Relate — e.g. consumables can only link a contract.
const rootOptions = computed(() =>
  [
    addRelationOptions.value.length && {
      text: tc('add_relation', 2),
      value: MODE_LINK,
      key: MODE_LINK,
    },
    createRelationOptions.value.length && {
      text: t('create_and_relate'),
      value: MODE_CREATE,
      key: MODE_CREATE,
    },
  ].filter(Boolean)
)

// With a single mode left, the first step would be a menu of one; go straight
// to its modules.
const activeMode = computed(
  () => mode.value || (rootOptions.value.length === 1 ? rootOptions.value[0].value : null)
)

const menuOptions = computed(() => {
  if (!activeMode.value) return rootOptions.value
  return activeMode.value === MODE_CREATE ? createRelationOptions.value : addRelationOptions.value
})

// Closing the menu ourselves to advance a step also fires its `hide`, so the
// reset has to sit out that transition — otherwise step 2 reopens back at the
// root and the module list is unreachable.
let advancingStep = false

const resetMode = () => {
  if (advancingStep) return
  if (!showDrawer.value && !showCreateDrawer.value) mode.value = null
}

const handleMenuSelected = (item) => {
  if (!item) return
  const value = item.value || item.key

  if (!activeMode.value) {
    mode.value = value
    advancingStep = true
    typeDropdown.value?.hide?.()
    // Reopen at the module level rather than making the user click the caret
    // again — the two selections are one gesture.
    nextTick(() => {
      typeDropdown.value?.show?.()
      advancingStep = false
    })
    return
  }

  selectedType.value = value
  // Read the mode BEFORE hiding: hide fires `resetMode`, and neither drawer is
  // open yet at that point, so it clears the mode this branch is about to test.
  const creating = activeMode.value === MODE_CREATE
  typeDropdown.value?.hide?.()
  // nextTick so the dropdown finishes closing before the drawer's own overlay
  // mounts over it.
  nextTick(() => {
    if (creating) showCreateDrawer.value = true
    else showDrawer.value = true
  })
}

const hideDrawer = () => {
  selectedType.value = null
  selectedAssetSubModuleName.value = null
  selectedItems.value = []
  creatingResource.value = {}
  showDrawer.value = false
  showCreateDrawer.value = false
  mode.value = null
}

const handleAddRelations = async () => {
  if (processing.value) return
  processing.value = true
  // Asset relations are stored against the concrete sub-type the picker landed
  // on, not the generic "asset" bucket.
  const targetType =
    selectedType.value === constants.ASSET ? selectedAssetSubModuleName.value : selectedType.value
  try {
    await bulkAddRelationApi(
      props.subModuleName || props.moduleName,
      props.resourceId,
      targetType,
      selectedItems.value.map(({ id }) => id)
    )
    emit('added', selectedType.value)
    hideDrawer()
  } finally {
    setTimeout(() => {
      processing.value = false
    }, 250)
  }
}
</script>
