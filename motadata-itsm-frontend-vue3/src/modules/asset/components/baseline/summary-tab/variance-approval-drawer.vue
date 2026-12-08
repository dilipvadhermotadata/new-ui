<template>
  <a @click="triggerHistory">
    <slot>
      <a variant="default" size="small">
        <span v-if="bulkAction">
          <MIcon name="check" class="action-menu-icon text-neutral" />
          <span class="ml-1 action-menu-text">
            {{ tc('approve') }}
          </span>
        </span>
        <span v-else>
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                shape="circle"
                class="mr-1"
                variant="default"
                :disabled="item.status === 'rejected_pending'"
                :style="successButtonStyle"
              >
                <MIcon name="check" />
              </MButton>
            </template>
            {{ tc('approve') }}
          </MTooltip>
        </span>
      </a>
    </slot>
    <FlotoDrawer width="55%" :open="showDrawer" class="flex" @hide="hideDrawer">
      <template #title>
        {{ tc('approve', 2) }}
      </template>
      <component
        :is="selectionComponent"
        :max-allowed-selection="1"
        selectable
        :module-name="selectedRelationType"
        :source-module-name="moduleName"
        searchable
        :fetch-fn="fetchEligableRelations"
        v-bind="$attrs"
        @selection-change="setSelectedItems"
        @ticket-sub-module-change="handleTicketSubModuleChange"
      />
      <template #actions="{ hide }">
        <MButton
          :disabled="selectedItems.length === 0 || selectedItems.length > 1"
          outline
          class="mr-2"
          :loading="processing"
          @click="handleAddRelations"
        >
          {{ t('add') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>
<script setup>
import { ref, computed } from 'vue'
import { searchTicketsApi } from '@/modules/ticket/ticket-api'
import { transformTicketForList } from '@/data/ticket'
import TicketSelectionContainer from './ticket-selection-container.vue'
import { VarianceApprovalApi } from '../../../asset-api'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@/utils/color'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'VarianceApprovalDrawer' })

const props = defineProps({
  item: { type: [Object, Array], default: undefined },
  variance: { type: Array, default: undefined },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  bulkAction: { type: Boolean, default: false },
  selectedItemsId: { type: Array, default: undefined },
})

const emit = defineEmits(['refresh', 'trigger'])

const { theme } = usePreferenceComputed()
const { t, tc } = useI18n()

const processing = ref(false)
const selectedItems = ref([])
const showDrawer = ref(false)
const selectedTicketSubModuleName = ref(null)
const selectedRelationType = ref(Constants.REQUEST)
const moduleName = ref(Constants.REQUEST)

const successButtonStyle = computed(() => getTagStyleFromColor(colors.success, theme.value))

const selectionComponent = computed(() => {
  if ([Constants.REQUEST, Constants.CHANGE].indexOf(selectedRelationType.value) >= 0) {
    return TicketSelectionContainer
  }
  return 'template'
})

function handleAddRelations() {
  if (processing.value) return
  processing.value = true
  VarianceApprovalApi(
    props.selectedItemsId ? props.selectedItemsId : [props.item.id],
    props.resourceId,
    selectedTicketSubModuleName.value,
    selectedItems.value[0].id
  )
    .then(() => {
      emit('refresh')
      hideDrawer()
    })
    .finally(() => {
      setTimeout(() => {
        processing.value = false
      }, 250)
    })
}

function hideDrawer() {
  selectedRelationType.value = null
  selectedTicketSubModuleName.value = null
  selectedItems.value = []
  showDrawer.value = false
  emit('refresh')
}

function triggerHistory() {
  emit('trigger')
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

function transformFn() {
  if (
    [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE].indexOf(selectedRelationType.value) >=
    0
  ) {
    return transformTicketForList
  }
  return (e) => e
}

function fetchEligableRelations(targetModuleName, criterias, limit, offset) {
  return searchTicketsApi(
    targetModuleName || selectedRelationType.value,
    criterias,
    limit,
    offset
  ).then((data) => {
    return {
      ...data,
      items: data.items.map(transformFn()),
    }
  })
}

function setSelectedItems(items) {
  selectedItems.value = items
}

function handleTicketSubModuleChange(subModuleName) {
  selectedTicketSubModuleName.value = subModuleName
  selectedRelationType.value = subModuleName
}

defineExpose({
  triggerHistory,
})
</script>
