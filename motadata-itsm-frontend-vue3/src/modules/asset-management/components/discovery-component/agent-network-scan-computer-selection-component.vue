<template>
  <div class="flex flex-1 flex-col">
    <slot name="triger">
      <MRow :gutter="0">
        <MCol class="text-right relative">
          <a
            :disabled="!validateAddComputer"
            class="flex items-center"
            :style="isRtl ? { left: '2px' } : { right: '-2px' }"
            style="position: absolute; top: -2px; z-index: 1"
            @click="isAddDrawerOpen = true"
          >
            <MIcon name="plus-circle" class="mx-1" /> {{ t('add_computer') }}
          </a>
        </MCol>
      </MRow>
    </slot>
    <FlotoFormItem
      ref="selectedListRef"
      :key="renderCount"
      disabled
      :value="commaSeperatedValue"
      type="textarea"
      rows="5"
      :label="`${tc('computer')}`"
    />
    <FlotoDrawer :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template v-slot:title> {{ t('add_computer') }} </template>
      <template v-slot:trigger>
        <span />
      </template>
      <AgentNetworkScanComputerSelectionList
        selectable
        scrollable
        :form-data="formData"
        :default-selected-item-ids="modelValue"
        @selection-change="selectionChange"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          @click="handelAddSelectedItems"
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
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import AgentNetworkScanComputerSelectionList from './agent-network-scan-computer-selection-list.vue'

defineOptions({ name: 'AgentNetworkScanComputerSelectionComponent' })

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  formData: { type: Object, default: undefined },
  scrollable: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: false },
  validateAddComputer: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const renderCount = ref(1)
const selectedItems = ref([])
const isAddDrawerOpen = ref(false)
const selectedListRef = ref(null)

const commaSeperatedValue = computed(() => {
  return props.modelValue.join(', ')
})

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = newValue
  },
  { immediate: true }
)

const refresh = () => {
  selectedListRef.value?.refresh()
}

const selectionChange = (items) => {
  selectedItems.value = items.map((i) => i.hostName)
}

const handleDrawerHide = () => {
  isAddDrawerOpen.value = false
  renderCount.value++
}

const handelAddSelectedItems = () => {
  emit('update:modelValue', [...selectedItems.value])
  handleDrawerHide()
}

defineExpose({ refresh })
</script>
