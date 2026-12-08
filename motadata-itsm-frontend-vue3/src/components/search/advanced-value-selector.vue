<template>
  <MTag rounded variant="neutral-lighter" @close="handleRemove">
    <template v-slot:confirm-title>
      {{ t('confirm_remove_item', { item: source.name || value.value }) }}
    </template>
    <div class="tag-content mx-1">
      <MPopover
        ref="popover"
        :placement="popoverPlacment"
        transition-name="slide-up"
        overlay-class-name="picker-overlay"
        :open="isPopoverOpen"
        destroy-tooltip-on-hide
        @hide="cancelSelection"
      >
        <template v-slot:trigger>
          <span :title="tagTitle">
            {{ source.name }}
          </span>
        </template>
        <template #content>
          <MRow class="h-100 ignore-mousetrap min-w-0">
            <!-- dummy input for focus on mount -->
            <!-- <input ref="dummyInputRef" style="width: 0; border: none" /> -->
            <MCol class="flex flex-col h-100 min-w-0">
              <div
                class="flex flex-col min-h-0 max-h-[60vh] overflow-auto"
                style="min-width: 300px"
              >
                <SeviceCatalogCustomField
                  :get-popup-container="getPopupContainer"
                  :module-name="moduleName"
                  v-bind="$attrs"
                  @change="handleChange"
                />
              </div>
            </MCol>
          </MRow>
        </template>
      </MPopover>
    </div>
  </MTag>
</template>

<script setup>
import { ref, computed, inject, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@state/auth/authStore'
import SeviceCatalogCustomField from './value-picker/service-catalog-custom-field.vue'

defineOptions({
  name: 'AdvancedValueSelector',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  source: { type: Object, required: true },
  moduleName: { type: String, required: true },
  value: {
    type: Object,
    default: () => ({
      operator: {},
    }),
  },
})

// Emits
const emit = defineEmits(['change', 'remove', 'cancel'])

// Composables
const { t } = useI18n()
const authStore = useAuthStore()

// Inject
const searchBarContext = inject('searchBarContext', {})

// Template refs
const popover = ref(null)

// Reactive data
const isPopoverOpen = ref(false)

// Computed properties
const isRtl = computed(() => authStore.isRtl)

const popoverPlacment = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

const tagTitle = computed(() => {
  return `${props.source.name}`
})

const hasValue = computed(() => {
  return props.value.value !== undefined
})

// Methods
const handleRemove = () => {
  if (hasValue.value) {
    emit('remove')
    return
  }
  emit('cancel')
}

const cancelSelection = () => {
  isPopoverOpen.value = false
  emit('cancel')
}

const handleChange = (event) => {
  emit('change', event)
  // Close popover after value is selected
  isPopoverOpen.value = false
}

const getPopupContainer = () => {
  const panel = document.querySelector('.__panel')
  return panel || document.body
}

// Auto-open popover when component is mounted
onMounted(() => {
  nextTick(() => {
    // Auto-open the popover when the component is first shown
    isPopoverOpen.value = true
  })
})
</script>
<style lang="less" scoped>
.@{ant-prefix}-tag {
  .tag-content {
    max-width: 650px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
