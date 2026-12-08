<template>
  <a @click="triggerHistory">
    <slot>
      <a variant="default" size="small">
        <span v-if="bulkAction">
          <MIcon name="times" class="text-neutral-light mr-2 ml-1" />
          <span class="ml-1 action-menu-text">
            {{ tc('reject') }}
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
                :style="errorButtonStyle"
              >
                <MIcon name="times" />
              </MButton>
            </template>
            {{ tc('reject') }}
          </MTooltip>
        </span>
      </a>
    </slot>
    <FlotoDrawerForm
      :open="showCreateDrawer"
      :width="'65%'"
      @cancel="hideDrawer"
      @submit="handleCreateAndRelate"
    >
      <template v-slot:header>
        {{ t('create_type', { type: tc(selectedRelationType) }) }}
      </template>
      <component
        :is="formComponent"
        v-if="selectedRelationType && canShowForm"
        :value="creatingResource"
        :module-name="selectedRelationType"
        :processing="processing"
        :with-submit="false"
        :default-selected-assets="[]"
        @templateSelected="handleTemplateSelected"
        @change="handleChangeCreatingResource"
        @selection-change="setSelectedItems"
      />
      <FlotoLoadError v-else size="small" :use-margin-top="false" authorization-error />
      <template v-slot:actions="{ hide, submit }">
        <MButton
          :disabled="!canShowForm"
          outline
          class="mr-2"
          :loading="processing"
          @click="submit"
        >
          {{ t('create') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>
<script setup>
import { ref, computed } from 'vue'
import TicketForm from '@/modules/ticket/components/ticket-form.vue'
import { VarianceRejectApi } from '../../../asset-api'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@/utils/color'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'VarianceRejectionDrawer' })

const props = defineProps({
  item: { type: [Object, Array], default: undefined },
  variance: { type: Array, default: undefined },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  bulkAction: { type: Boolean, default: false },
  selectedItemsId: { type: Array, default: undefined },
})

const emit = defineEmits(['refresh', 'trigger'])

const { availableModules } = useLicenseComputed()
const { theme } = usePreferenceComputed()
const { t, tc } = useI18n()

const processing = ref(false)
const selectedRelationType = ref(Constants.CHANGE)
const moduleName = ref(Constants.CHANGE)
const showCreateDrawer = ref(false)
const creatingResource = ref({})
const selectedItems = ref([])

const errorButtonStyle = computed(() => getTagStyleFromColor(colors.error, theme.value))

const canShowForm = computed(() => {
  if (availableModules.value.indexOf(Constants.CHANGE) >= 0) {
    return true
  }
  return false
})

const formComponent = computed(() => {
  if ([Constants.CHANGE].indexOf(selectedRelationType.value) >= 0) {
    return TicketForm
  }
  return 'template'
})

function setSelectedItems(items) {
  selectedItems.value = items
}

function handleTemplateSelected(template) {
  if (!Object.keys(template).length) {
    creatingResource.value = {}
  }
}

function handleChangeCreatingResource(data) {
  creatingResource.value = {
    ...creatingResource.value,
    ...data,
  }
}

function handleCreateAndRelate() {
  if (processing.value) return
  processing.value = true
  const relModuleName = selectedRelationType.value
  VarianceRejectApi(
    props.selectedItemsId ? props.selectedItemsId : [props.item.id],
    props.resourceId,
    {
      ...creatingResource.value,
      moduleName: relModuleName,
    }
  )
    .then(() => {
      emit('refresh')
      hideDrawer()
      creatingResource.value = {}
    })
    .finally(() => {
      setTimeout(() => {
        processing.value = false
      }, 300)
    })
}

function hideDrawer() {
  showCreateDrawer.value = false
  creatingResource.value = {}
  selectedItems.value = []
}

function triggerHistory() {
  emit('trigger')
  setTimeout(() => {
    showCreateDrawer.value = true
  }, 400)
}

defineExpose({
  triggerHistory,
})
</script>
