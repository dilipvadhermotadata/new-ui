<template>
  <div class="flex flex-1 flex-col">
    <MRow :gutter="0">
      <MCol class="text-right relative">
        <FlotoAnchorLink
          :aria-label="`${t('add_remote_office')}`"
          class="flex items-center"
          :style="
            isRtl
              ? { position: 'absolute', top: '-24px', left: '2px' }
              : { position: 'absolute', top: '-24px', right: '2px' }
          "
          @click="isAddDrawerOpen = true"
        >
          <MIcon name="plus-circle" class="mr-1" /> {{ t('add_remote_office') }}
        </FlotoAnchorLink>
      </MCol>
    </MRow>
    <div class="flex flex-col flex-1">
      <SelectedDeploymentTargets
        :items="modelValue"
        :remote-offices="remoteOffices"
        @change="handleItemChange"
        @remove="handleDelete"
      />
    </div>
    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template #title>
        {{ t('add_remote_office') }}
      </template>
      <template #trigger><span /></template>
      <RemoteOfficeSelectionList
        selectable
        scrollable
        :excluded-ids="(modelValue || []).map((i) => i.remoteOfficeId)"
        @selection-change="selectionChange"
      />
      <template #actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          @click="handelAddSelectedItems"
        >
          {{ tc('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">{{ t('cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import RemoteOfficeSelectionList from '@components/item-selection-list/remote-office-list.vue'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api'
import SelectedDeploymentTargets from './selected-deployment-targets.vue'
import { useAuthComputed } from '@state/auth/helpers'

defineOptions({ name: 'DeploymentTargetComponent' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:model-value'])
const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const selectedItems = ref([])
const remoteOffices = ref([])
const isAddDrawerOpen = ref(false)

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = newValue
    getSelectedOsApplicationItems(newValue)
  },
  { immediate: true }
)

function getSelectedOsApplicationItems(newValue) {
  if (newValue && newValue.length) {
    const ids = newValue.map((i) => i.remoteOfficeId)
    getRemoteOfficesApi({ ids }).then(({ items }) => {
      remoteOffices.value = items
    })
  }
}

function handleItemChange(change) {
  const index = selectedItems.value.map((i) => i.remoteOfficeId).indexOf(change.remoteOfficeId)
  const computerScopeRests = [
    ...selectedItems.value.slice(0, index),
    change,
    ...selectedItems.value.slice(index + 1),
  ]
  emit('update:model-value', computerScopeRests)
}

function handleDelete({ remoteOfficeId }) {
  const computerScopeRests = selectedItems.value.filter((i) => i.remoteOfficeId !== remoteOfficeId)
  emit('update:model-value', computerScopeRests)
  return Promise.resolve({})
}

function selectionChange(items) {
  selectedItems.value = items.map((i) => ({ remoteOfficeId: i.id }))
}

function handelAddSelectedItems() {
  emit('update:model-value', [...props.modelValue, ...selectedItems.value])
  isAddDrawerOpen.value = false
}
</script>
