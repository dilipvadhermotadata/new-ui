<template>
  <div class="relation-content-root">
    <!-- V1 only. The module name already labels the filter chip above the list
         ("Request 24"), so repeating it as a heading over the cards is noise —
         the reference goes straight from the chips to the cards. -->
    <div v-if="!isV2" class="flex">
      <h6 class="relation-content-title text-primary">
        {{ title }}
      </h6>
    </div>
    <RelationCardsV2
      v-if="isV2"
      ref="destinationList"
      :fetch-fn="fetchRelations"
      :module-name="destinationModuleName"
      :disabled="disabled"
      @remove="removeRelation"
    />
    <component
      :is="listComponent"
      v-else
      ref="destinationList"
      :scrollable="false"
      :module-name="destinationModuleName"
      :has-actions="!disabled || showRelationshipQuickView"
      :show-no-data="true"
      :hidden-columns="hiddenColumns"
      :fetch-fn="fetchRelations"
      :internal-link="!disabled"
      :linkable="!disabled"
      :use-dynamic-columns="false"
      skip-init
    >
      <template #action="{ item, stickAction, unstickAction }">
        <div class="flex items-center">
          <MTooltip v-if="showRelationshipQuickView">
            <template #trigger>
              <MButton
                :id="`view-relationships-btn-${item.id}`"
                variant="transparent"
                class="small-icon-button"
                @click="openRelationshipQuickView(item)"
              >
                <MIcon name="relationship" class="text-light" size="lg" />
              </MButton>
            </template>
            {{ tc('view_relationship', 2) }}
          </MTooltip>
          <FlotoDeleteBtn
            v-if="!disabled"
            :message="
              item.relationType === 'child'
                ? t('confirm_unmerge_item', { item: tc('request') })
                : t('confirm_remove_item', { item: tc('relation') })
            "
            @trigger="stickAction"
            @cancel="unstickAction"
            @confirm="removeRelation(item)"
          >
            <MTooltip>
              <template #trigger>
                <MButton variant="transparent" class="small-icon-button">
                  <MIcon name="rejected" class="text-secondary-red" size="lg" />
                </MButton>
              </template>
              {{ t('remove') }}
            </MTooltip>
          </FlotoDeleteBtn>
        </div>
      </template>
    </component>
    <RelationshipQuickViewDrawer
      v-if="quickViewItem"
      :key="quickViewItem.id"
      :item="quickViewItem"
      :module-name="destinationModuleName"
      @hide="quickViewItem = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import RelationCardsV2 from './relation-cards-v2.vue'
import TicketSelectionList from '@/components/item-selection-list/ticket-list.vue'
import KnowledgeSelectionList from '@/components/item-selection-list/knowledge-list.vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import ContractSelectionList from '@/components/item-selection-list/contract-list.vue'
import PurchaseSelectionList from '@/components/item-selection-list/purchase-list.vue'
import ProjectSelectionList from '@/components/item-selection-list/project-list.vue'
import { getRelationsApi, deleteRelationApi, unmergedRelationApi } from './relation-api'
import { transformTicketForList } from '@/data/ticket'
import { transformKnowledge } from '@/data/knowledge'
import { transformAssetForList } from '@/data/asset'
import { transformContract } from '@/data/contract'
import { transformPurchaseForList } from '@/data/purchase'
import { transformProjectForList } from '@/data/project'
import { useI18n } from '@/composables/useI18n'
import { useInitTicketModule } from '@/modules/ticket/composables/useInitTicketModule'
import { useItemSelectionList } from '@/composables/useItemSelectionList'
import { usePreferenceComputed } from '@/state/preference/helpers'
import RelationshipQuickViewDrawer from './relationship-quick-view-drawer.vue'

defineOptions({ name: 'RelationContent' })

const { t, tc } = useI18n()
const initTicketModule = useInitTicketModule()
const { initModule } = useItemSelectionList()
const { myAllowedModules } = usePreferenceComputed()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  sourceModuleName: { type: String, required: true },
  destinationModuleName: { type: String, required: true },
  sourceId: { type: Number, required: true },
  title: { type: String, required: true },
  relationType: { type: String, default: undefined },
  isApproval: { type: Boolean, default: false },
})

const emit = defineEmits(['related-items-received', 'related-ids-received', 'relation-removed'])

const destinationList = ref(null)
const quickViewItem = ref(null)

// V2 ticket detail (detail-v2.vue) → render prototype relation cards instead of
// the selection-list table, reusing the same fetch + remove logic.
const isV2 = inject('ticketDetailV2', false)

const constants = {
  REQUEST: 'request',
  PROBLEM: 'problem',
  CHANGE: 'change',
  RELEASE: 'release',
  ASSET: 'asset',
  KNOWLEDGE: 'knowledge',
  CMDB: 'cmdb',
  CONTRACT: 'contract',
  PURCHASE: 'purchase',
  PROJECT: 'project',
}

// REL_001: quick-view icon only on Asset/CI related tabs, and only when the user
// can View that entity (module presence in myAllowedModules == view permission).
const showRelationshipQuickView = computed(() => {
  const allowed = myAllowedModules.value || []
  if (props.destinationModuleName === constants.ASSET) return allowed.includes(constants.ASSET)
  if (props.destinationModuleName === constants.CMDB) return allowed.includes(constants.CMDB)
  return false
})

const openRelationshipQuickView = (item) => {
  quickViewItem.value = item
}

const hiddenColumns = computed(() => {
  if ([constants.REQUEST, constants.PROBLEM].includes(props.destinationModuleName)) {
    return props.relationType === 'child' ? ['due_by'] : ['due_by', 'requesterId']
  }
  if (props.destinationModuleName === constants.ASSET) {
    return ['ipAddress', 'hostName']
  }
  return undefined
})

const listComponent = computed(() => {
  if (
    [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE].includes(
      props.destinationModuleName
    )
  ) {
    return TicketSelectionList
  }
  if (props.destinationModuleName === constants.KNOWLEDGE) {
    return KnowledgeSelectionList
  }
  if (props.destinationModuleName === constants.ASSET) {
    return AssetSelectionList
  }
  if (props.destinationModuleName === constants.CMDB) {
    return AssetSelectionList
  }
  if (props.destinationModuleName === constants.CONTRACT) {
    return ContractSelectionList
  }
  if (props.destinationModuleName === constants.PURCHASE) {
    return PurchaseSelectionList
  }
  if (props.destinationModuleName === constants.PROJECT) {
    return ProjectSelectionList
  }
  return 'template'
})

const transformFn = () => {
  if (
    [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE].includes(
      props.destinationModuleName
    )
  ) {
    return transformTicketForList
  }
  if (props.destinationModuleName === constants.KNOWLEDGE) {
    return transformKnowledge
  }
  if (props.destinationModuleName === constants.ASSET) {
    return transformAssetForList
  }
  if (props.destinationModuleName === constants.CMDB) {
    return transformAssetForList
  }
  if (props.destinationModuleName === constants.CONTRACT) {
    return transformContract
  }
  if (props.destinationModuleName === constants.PURCHASE) {
    return transformPurchaseForList
  }
  if (props.destinationModuleName === constants.PROJECT) {
    return transformProjectForList
  }
  return (e) => e
}

const TICKET_MODULES = [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE]

onMounted(() => {
  if (
    props.sourceModuleName === constants.CONTRACT &&
    [constants.REQUEST].includes(props.destinationModuleName)
  ) {
    // Contract → Request needs full initialization (form fields, custom rules, etc.)
    initTicketModule(props.destinationModuleName, false)
  } else if (TICKET_MODULES.includes(props.destinationModuleName)) {
    // Fetch statuses and priorities for the destination ticket module so that
    // FlotoStatusPicker can resolve statusId → label after a page refresh.
    // Without this, the Relations panel shows "--" for status on hard refresh
    // because the Pinia store is empty and skip-init prevents ticket-list from
    // self-initializing.
    initModule(props.destinationModuleName)
  }
})

const fetchRelations = (_, criterias, limit, offset) => {
  return getRelationsApi(
    props.sourceModuleName,
    props.sourceId,
    props.destinationModuleName,
    props.relationType,
    limit,
    offset,
    props.isApproval ? { isApproval: true } : {}
  ).then((data) => {
    emit('related-items-received', data.items)
    data.items = data.items.map(transformFn())
    emit(
      'related-ids-received',
      data.items.map(({ id }) => id)
    )
    return data
  })
}

const removeRelation = (item) => {
  if (item.relationType === 'child') {
    unmergedRelationApi(item.relationId).then(() => {
      destinationList.value.refresh()
      emit('relation-removed', {
        sourceModuleName: props.sourceModuleName,
        destinationModuleName: props.destinationModuleName,
      })
    })
  } else {
    deleteRelationApi(item.relationId, props.sourceModuleName).then(() => {
      destinationList.value.refresh()
      emit('relation-removed', {
        sourceModuleName: props.sourceModuleName,
        destinationModuleName: props.destinationModuleName,
      })
    })
  }
}
</script>

<style lang="less" scoped>
.relation-content-root {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* V1 relation section heading. Colour stays on the .text-primary global. */
.relation-content-title {
  padding: 0 4px;
  margin-bottom: 8px;
  font-weight: 600;
}
</style>
