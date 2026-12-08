<template>
  <div class="flex flex-1 flex-col">
    <MCol :size="6" class="!flex-none">
      <FlotoFormItemReadOnly :label="t('module')">
        <FlotoDropdownPicker v-model="ticketModuleName" as-input :options="ticketModuleOptions" />
      </FlotoFormItemReadOnly>
    </MCol>
    <MDivider />
    <TicketSelectionList
      v-if="ticketModuleName && canShowList"
      :key="ticketModuleName"
      :selectable="selectable"
      :searchable="searchable"
      :module-name="ticketModuleName"
      :fetch-fn="fetchTicketFn"
      v-bind="$attrs"
      @selection-change="handleSelectionChange"
    />
    <FlotoLoadError v-else size="small" :use-margin-top="false" authorization-error />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import TicketSelectionList from '@/components/item-selection-list/ticket-list.vue'
import { searchTicketsApi } from '@/modules/ticket/ticket-api'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TicketSelectionContainer' })

// Props
const props = defineProps({
  sourceModuleName: { type: String, required: true },
  fetchFn: { type: Function, default: undefined },
  selectable: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default() {
      return []
    },
  },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  defaultSelectedItemIds: {
    type: Array,
    default() {
      return []
    },
  },
})

// Emits
const emit = defineEmits(['selection-change', 'ticket-sub-module-change'])

// Composables
const { availableModules } = useLicenseComputed()
const { t } = useI18n()

// Reactive data
const ticketModuleName = ref(Constants.REQUEST)

// Computed properties
const ticketModuleOptions = computed(() => {
  return [
    {
      text: t(Constants.REQUEST),
      key: Constants.REQUEST,
      disabled: (availableModules.value || []).indexOf(Constants.REQUEST) === -1,
    },
    {
      text: t(Constants.CHANGE),
      key: Constants.CHANGE,
      disabled: (availableModules.value || []).indexOf(Constants.CHANGE) === -1,
    },
  ]
})

const canShowList = computed(() => {
  const availableOptions = ticketModuleOptions.value.filter((option) => option.disabled === false)
  return !!availableOptions.length
})

// Methods
const fetchTicketFn = (module, criterias, limit, offset) => {
  if (props.fetchFn) {
    return props.fetchFn(module, criterias, limit, offset)
  } else {
    return searchTicketsApi(ticketModuleName.value, criterias, limit, offset)
  }
}

const handleSelectionChange = (items) => {
  emit('selection-change', items)
  emit('ticket-sub-module-change', ticketModuleName.value)
}

// Watchers
watch(ticketModuleName, (newValue, preValue) => {
  if (newValue !== preValue) {
    emit('selection-change', [])
    emit('ticket-sub-module-change', newValue)
  }
})

// Lifecycle
onMounted(() => {
  emit('ticket-sub-module-change', ticketModuleName.value)
})
</script>
