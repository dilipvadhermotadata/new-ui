<template>
  <div class="flex flex-1 flex-col">
    <slot name="triger">
      <MRow :gutter="0">
        <MCol class="text-right relative mb-2">
          <MButton variant="primary" @click="handleDrawerShow">
            {{ t('add_relation') }}
          </MButton>
        </MCol>
      </MRow>
    </slot>
    <SLASelectionList
      ref="selectedListRef"
      :key="renderCount"
      :fetch-fn="fetchRelations"
      has-actions
    >
      <template v-slot:action="{ item, stickAction, unstickAction }">
        <FlotoDeleteBtn
          v-if="item.relationType !== 'child'"
          :message="t('confirm_remove_item', { item: tc('relation') })"
          @trigger="stickAction"
          @cancel="unstickAction"
          @confirm="removeRelation(item)"
        >
          <MTooltip>
            <template v-slot:trigger>
              <MIcon name="rejected" size="lg" />
            </template>
            {{ t('remove') }}
          </MTooltip>
        </FlotoDeleteBtn>
      </template>
    </SLASelectionList>
    <FlotoDrawer :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template v-slot:title>
        {{ tc('add_relation', 2) }}
      </template>
      <template v-slot:trigger>
        <span />
      </template>
      <SLASelectionList
        selectable
        scrollable
        :module-name="moduleName"
        :fetch-fn="fetchEligableRelations"
        @selection-change="selectionChange"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!(selectedItems || []).length"
          variant="primary"
          :loading="processing"
          @click="handleAddRelations"
        >
          {{ tc('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { transformSlaForList } from '@data/sla'
import {
  getRelationsApi,
  deleteRelationApi,
  getEligableRelationApi,
  bulkAddRelationApi,
} from '@components/relation/relation-api'
import SLASelectionList from './sla-list.vue'

defineOptions({ name: 'SlaRelationSelection' })

const { t, tc } = useI18n()
const props = defineProps({
  resourceId: {
    type: Number,
    required: true,
  },
  moduleName: { type: String, default: undefined },
})

const emit = defineEmits(['change'])

const processing = ref(false)
const selectedItems = ref([])
const renderCount = ref(1)
const isAddDrawerOpen = ref(false)
const selectedListRef = ref(null)

function fetchEligableRelations(_, limit, offset) {
  return getEligableRelationApi(
    {
      moduleName: Constants.SLA_POLICY,
      id: props.resourceId,
    },
    Constants.SLA_POLICY,
    undefined,
    limit,
    offset
  ).then((data) => {
    return {
      ...data,
      items: data.items.map(transformSlaForList),
    }
  })
}

function fetchRelations(_, limit, offset) {
  return getRelationsApi(
    Constants.SLA_POLICY,
    props.resourceId,
    Constants.SLA_POLICY,
    'related',
    limit,
    offset
  ).then((data) => {
    data.items = data.items.map(transformSlaForList)
    return data
  })
}

function removeRelation(item) {
  deleteRelationApi(item.relationId, Constants.SLA_POLICY).then(() => {
    refresh()
  })
}

function refresh() {
  selectedListRef.value.refresh()
}

function selectionChange(items) {
  selectedItems.value = items.map((i) => i.id)
}

function handleDrawerHide() {
  isAddDrawerOpen.value = false
  renderCount.value++
}

function handleAddRelations() {
  if (processing.value) {
    return
  }
  processing.value = true
  const moduleName = Constants.SLA_POLICY
  bulkAddRelationApi(moduleName, props.resourceId, moduleName, selectedItems.value)
    .then(() => {
      handleDrawerHide()
    })
    .finally(() => {
      setTimeout(() => {
        processing.value = false
      }, 250)
    })
}

function handleDrawerShow() {
  isAddDrawerOpen.value = true
  selectedItems.value = []
}
</script>
