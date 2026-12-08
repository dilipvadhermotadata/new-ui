<template>
  <a @click="trigger">
    <slot>
      <MButton id="preview-btn" variant="default">
        {{ tc('preview') }}
      </MButton>
    </slot>
    <FlotoDrawer ref="drawer" width="80%" :open="isDrawerOpen" @hide="isDrawerOpen = false">
      <template #title> {{ tc('preview') }} </template>
      <ComputerSelectionList
        searchable
        :module-name="moduleName"
        :selectable="false"
        scrollable
        :fetch-fn="fetchFn"
      />
      <template #actions="{ hide }">
        <MButton id="done-btn" variant="default" class="ml-2" @click="hide">
          {{ tc('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ComputerSelectionList from '@components/item-selection-list/computer-list.vue'
import { transformComputerScopeRestsForServer } from '@data/remote-deployment'
import { computerTargetPreviewApi } from '@modules/computer/computer-api'
import Constants from '@constants'

defineOptions({ name: 'TargetPreviewDrawer' })

const props = defineProps({
  moduleName: { type: String, default: () => Constants.PATCH_COMPUTERS },
  target: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()

const isDrawerOpen = ref(false)

const targetData = computed(() => {
  return {
    ...props.target,
    preview: true,
    computerScopeRests: transformComputerScopeRestsForServer(props.target.computerScopeRests || []),
  }
})

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function fetchFn(filters, criterias, limit, offset) {
  return computerTargetPreviewApi(criterias, limit, offset, targetData.value)
}
</script>
