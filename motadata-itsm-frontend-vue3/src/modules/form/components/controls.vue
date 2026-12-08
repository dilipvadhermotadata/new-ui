<template>
  <div>
    <MRow :gutter="0" class="!pl-2">
      <MCol class="!pl-2">
        <h6 class="text-primary inline-block mr-1" :class="{ 'px-4': usePadding }">
          {{ controlsTitle || t('custom_fields') }}
        </h6>
        <!-- <MIcon name="info-circle" class="text-neutral-light" /> -->
      </MCol>
    </MRow>
    <div v-for="(groupElements, groupKey) in groupedElements" :key="groupKey" class="mb-3 ml-2">
      <div class="font-semibold text-sm text-light mb-2 pl-2">
        {{ t(groupKey) }}
      </div>
      <VueDraggable
        :model-value="groupElements"
        :group="{ name: 'control', put: false, pull: 'clone' }"
        :sort="false"
        :animation="150"
        class="flex flex-col ml-2"
        :clone="cloneControl"
        :disabled="$attrs['disabled']"
      >
        <Control v-for="element in groupElements" :key="element.type" :control="element" />
      </VueDraggable>
    </div>
    <template v-if="system.length > 0 && data.currentModule === Constants.SERVICE_CATALOG">
      <MDivider />
      <!-- remove system fields from form builder -->
      <MRow :gutter="0">
        <MCol>
          <h6 class="text-primary inline-block mr-1" :class="{ 'px-4': usePadding }">
            {{ t('system_fields') }}
          </h6>
        </MCol>
      </MRow>
      <div class="!mb-3 !ml-2">
        <FlotoContentLoader :loading="data.loading" skeleton="form" :class="{ 'px-4': usePadding }">
          <VueDraggable
            class="!ml-2 flex-col !flex flex-wrap"
            :model-value="system"
            :clone="cloneControl"
            :animation="150"
            :group="{ name: 'control', put: false, pull: 'clone' }"
            :sort="false"
            :disabled="$attrs['disabled']"
          >
            <Control v-for="element in system" :key="element.type" :control="element" />
          </VueDraggable>
        </FlotoContentLoader>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { data, methods } from '../state'
import { VueDraggable } from 'vue-draggable-plus'
import Control from './control.vue'
import GroupBy from 'lodash/groupBy'

defineOptions({
  name: 'FormControls',
})

const props = defineProps({
  usePadding: { type: Boolean, default: false },
  controlsTitle: { type: String, default: undefined },
  excluded: {
    type: Array,
    default() {
      return []
    },
  },
  defaultFieldAttributes: {
    type: Object,
    default() {
      return {}
    },
  },
})

const { t } = useI18n()

// Must be a stable reference: useDraggable reads `clone` once at setup, so an
// inline arrow would freeze the first render's defaultFieldAttributes.
const cloneControl = (control) =>
  methods.convertControlToForm(control, props.defaultFieldAttributes)

// Computed properties
const groupedElements = computed(() => {
  // Only use elements that are not excluded
  const filtered = data.availableControls.elements
    .filter((e) => props.excluded.indexOf(e.type) === -1)
    .map((control) => ({
      ...control,
      ...{ icon: control.icon },
    }))
  const grouped = GroupBy(filtered, 'group')
  return grouped
})

const system = computed(() => {
  return data.availableControls.system
    .filter((f) => data.alreadyUsedSystemControls.indexOf(f.type) === -1)
    .map((control) => {
      return {
        ...control,
        ...{ icon: control.icon },
      }
    })
})

// No methods needed - Vue 2 didn't have handleControlChange
</script>
