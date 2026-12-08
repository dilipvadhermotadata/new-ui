<template>
  <div class="flex flex-1 flex-col">
    <MRow :gutter="0">
      <MCol class="text-right relative">
        <a
          role="button"
          tabindex="0"
          :aria-label="`${tc('add_application', 2)}`"
          class="flex items-center"
          :style="
            isRtl
              ? { position: 'absolute', top: '-26px', left: '2px' }
              : { position: 'absolute', top: '-26px', right: '2px' }
          "
          @keydown.space.enter.stop="isAddDrawerOpen = true"
          @click="isAddDrawerOpen = true"
        >
          <MIcon name="plus-circle" class="mx-1" /> {{ tc('add_application', 2) }}
        </a>
      </MCol>
    </MRow>

    <OsApplicationList
      :key="renderCount"
      class="-mx-4"
      has-actions
      :platform-name="platformName"
      :scrollable="scrollable"
      :delete-fn="handleDelete"
      :show-no-data="showNoData"
      :manual-patch="manualPatch"
      :ids="modelValue"
    />

    <FlotoDrawer width="55%" class="flex" :open="isAddDrawerOpen" @hide="handleDrawerHide">
      <template v-slot:title>
        {{ tc('add_os_component_application', 2) }}
      </template>
      <template v-slot:trigger><slot /></template>
      <OsApplicationList
        searchable
        :excluded-ids="modelValue"
        :platform-name="platformName"
        selectable
        scrollable
        :manual-patch="manualPatch"
        @selection-change="handleSelectionChange"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          @click="handleAddAction"
        >
          {{ tc('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">{{ tc('cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import OsApplicationList from '@components/item-selection-list/os-application-list.vue'
import { useAuthComputed } from '@state/auth/helpers'

defineOptions({ name: 'OsApplicationSelectionComponent' })

// v-model support
const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  platformName: { type: String, default: 'windows' },
  manualPatch: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value'])

const { t, tc } = useI18n()
const authComputed = useAuthComputed()
const isRtl = computed(() => authComputed.isRtl?.value || false)

const selectedItems = ref([])
const isAddDrawerOpen = ref(false)
const renderCount = ref(1)

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = props.modelValue
  },
  { immediate: true }
)

function refresh() {
  renderCount.value += 1
}

function handleDrawerHide() {
  isAddDrawerOpen.value = false
}

function handleSelectionChange(items) {
  selectedItems.value = items.map((i) => i.id)
}

function handleDelete({ id }) {
  const ids = (selectedItems.value || []).filter((currentId) => id !== currentId)
  emit('update:model-value', ids)
  return Promise.resolve({})
}

function handleAddAction() {
  const next = [...props.modelValue, ...selectedItems.value]
  emit('update:model-value', next)
  refresh()
  handleDrawerHide()
}

// Expose methods for parent components
defineExpose({
  refresh,
})
</script>
