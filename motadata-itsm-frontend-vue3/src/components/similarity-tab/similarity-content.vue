<template>
  <div class="flex flex-col">
    <component
      :is="listComponent"
      v-if="listComponent"
      ref="destinationList"
      selectable
      searchable
      no-height
      hide-search-selector
      allow-bulk-action
      :module-name="destinationModuleName"
      :hidden-columns="hiddenColumns"
      :defautl-primary="source"
      :scrollable="false"
      :fetch-fn="similaritiesFetcher"
      :has-actions="false"
      :internal-link="!disabled"
      :linkable="!disabled"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import TicketSelectionList from '@/components/item-selection-list/ticket-list.vue'
import KnowledgeSelectionList from '@/components/item-selection-list/knowledge-list.vue'
import { getSimilaritiesApi } from './similarity-api'
import { transformTicketForList } from '@/data/ticket'
import { transformKnowledge } from '@/data/knowledge'
import constants from '@/constants'

const props = defineProps({
  disabled: { type: Boolean, default: false },
  sourceModuleName: { type: String, required: true },
  destinationModuleName: { type: String, required: true },
  sourceId: { type: Number, required: true },
  source: { type: Object, required: true },
  title: { type: String, required: true },
  relationType: { type: String, default: undefined },
  isApproval: { type: Boolean, default: false },
  noHeight: { type: Boolean, default: false },
})

/**
 * Hidden columns depending on module type
 */
const hiddenColumns = computed(() => {
  return [constants.REQUEST, constants.PROBLEM].includes(props.destinationModuleName)
    ? ['due_by']
    : []
})

/**
 * Map module type -> Component
 */
const listComponent = computed(() => {
  if (
    [constants.REQUEST, constants.PROBLEM, constants.CHANGE].includes(props.destinationModuleName)
  ) {
    return TicketSelectionList
  }
  if (props.destinationModuleName === constants.KNOWLEDGE) {
    return KnowledgeSelectionList
  }
  return null // prevent recursive error instead of 'template'
})

/**
 * Map module type -> Transform function
 */
const transformFn = computed(() => {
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
  return (e) => e
})

/**
 * API fetcher with transform
 * Note: First parameter is moduleName from ticket-list.vue but we ignore it
 * as we use props.destinationModuleName instead
 */
const similaritiesFetcher = async (moduleName, criterias, limit, offset) => {
  const options = props.isApproval ? { isApproval: true } : {}

  const data = await getSimilaritiesApi(
    props.sourceModuleName,
    props.sourceId,
    props.destinationModuleName,
    criterias,
    limit,
    offset,
    options
  )

  return {
    ...data,
    items: data.items.map(transformFn.value),
  }
}
</script>
