<template>
  <MPopover
    ref="popoverRef"
    trigger="click"
    :open="isPopoverOpen"
    overlay-class-name="picker-overlay keyword-selector keyword-popover"
    :placement="placement"
    :auto-adjust-overflow="true"
    :get-popup-container="popupContainer"
    @update:open="handleVisibilityChange"
  >
    <template #trigger="{ show: openModal }">
      <slot :show="openModal">
        <a
          ref="keywordTriggerRef"
          :aria-label="computedTriggerText"
          class="keyword-trigger"
          role="button"
          tabindex="0"
          @keydown.enter.space.stop="handleKeydown"
          @click="openModal"
        >
          <small>{{ computedTriggerText }}</small>
        </a>
      </slot>
    </template>
    <template #title>
      <div class="!flex !justify-between items-center">
        <h6 class="m-0 !ml-2">{{ tc('placeholder', 2) }}</h6>
        <MButton shape="circle" variant="transparent" :shadow="false" @click="handleHide">
          <MIcon name="times" />
        </MButton>
      </div>
    </template>
    <template #content>
      <MRow class="!flex !flex-col flex-auto min-h-0">
        <MCol class="!flex !flex-col flex-auto min-h-0">
          <div class="flex flex-col p-2">
            <MInput ref="formRef" v-model="searchTerm" :placeholder="t('search')">
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </div>

          <FlotoScrollView class="flex-auto min-h-0">
            <MCol
              v-for="(keywords, key) in currentKeywords"
              :key="key"
              :size="12"
              class="!mb-4 p-2"
            >
              <h5 class="text-neutral-light !mb-0">{{ key }}</h5>
              <MDivider class="!mt-0" />
              <MTag
                v-for="keyword in keywords"
                :key="keyword.keyword"
                tabindex="0"
                :aria-label="keyword.name"
                role="button"
                rounded
                variant="default"
                class="!mb-2"
                :closable="false"
                :title="keyword.name"
                @click="handleKeywordSelected(keyword)"
                @keydown.prevent.stop.enter="handleKeywordSelected(keyword)"
              >
                {{ keyword.name }}
              </MTag>
            </MCol>
            <FlotoNoData v-if="!(Object.keys(currentKeywords || {}) || []).length" size="small" />
          </FlotoScrollView>
        </MCol>
      </MRow>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, useAttrs } from 'vue'
import PickBy from 'lodash/pickBy'
import { searchList } from '@utils/arr'
// Local focus handling; not using popup manager utilities here
import { generateId } from '@/utils/id'
import { useKeywordComputed, useKeywordMethods } from '@/state/keyword'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'KeywordSelector' })

const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
  placement: { type: String, required: true },
  isResponseTemplate: { type: Boolean, default: false },
  triggerText: {
    type: String,
    default: undefined,
  },
  availableKeywords: { type: Object, default: undefined },
  onlyEmailPlaceholder: { type: Boolean, default: false },
  onlyContactNoPlaceholder: { type: Boolean, default: false },
  autoClose: { type: Boolean, default: false },
  additionalUrlParams: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['selected', 'hide', 'is-open'])

const guid = generateId()
const searchTerm = ref('')
const initialFocusedElement = ref()
const formRef = ref(null)
const keywordTriggerRef = ref(null)
const popoverRef = ref(null)
const isPopoverOpen = ref(false)
const attrs = useAttrs()

const currentModuleName = computed(() => {
  return props.subModuleName || props.moduleName
})

const computedTriggerText = computed(() => {
  return props.triggerText || `${t('insert_placeholder')}`
})

const handleVisibilityChange = (open) => {
  isPopoverOpen.value = open
  emit('is-open', open)
  if (open) {
    handleOpen()
  } else {
    handleClose()
  }
}

const { keywords: moduleKeywords } = useKeywordComputed(currentModuleName.value)
const { fetchKeywords, fetchResponseTemplateKeywords } = useKeywordMethods(currentModuleName.value)

const popupContainer = () => {
  // Use provided container if available
  if (attrs['get-popup-container']) {
    return attrs['get-popup-container']()
  }

  const baseEl = initialFocusedElement.value || document.activeElement
  return baseEl?.closest?.('.ant-row') || baseEl?.closest?.('.__panel') || document.body
}

const currentKeywords = computed(() => {
  let allKeywords = props.availableKeywords || moduleKeywords.value
  if (searchTerm.value) {
    allKeywords = PickBy(allKeywords, (keywords) => {
      return searchList(keywords, searchTerm.value).length
    })
    Object.keys(allKeywords).forEach((key) => {
      allKeywords[key] = searchList(allKeywords[key], searchTerm.value)
    })
  }
  if (props.onlyEmailPlaceholder) {
    allKeywords = PickBy(allKeywords, (keywords) => {
      return searchList(keywords, 'TextFieldRest', 'customFieldType', 0).length
    })
    Object.keys(allKeywords).forEach((key) => {
      allKeywords[key] = searchList(allKeywords[key], 'TextFieldRest', 'customFieldType', 0)
    })
  }
  if (props.onlyContactNoPlaceholder) {
    allKeywords = PickBy(allKeywords, (keywords) => {
      return searchList(keywords, 'NumberFieldRest', 'customFieldType', 0).length
    })
    Object.keys(allKeywords).forEach((key) => {
      allKeywords[key] = searchList(allKeywords[key], 'NumberFieldRest', 'customFieldType', 0)
    })
  }
  return allKeywords
})

onMounted(() => {
  if (props.availableKeywords) return
  if (moduleKeywords.value && Object.keys(moduleKeywords.value).length === 0) {
    if (props.isResponseTemplate) {
      fetchResponseTemplateKeywords()
    } else {
      fetchKeywords(props.additionalUrlParams)
    }
  }
})

const handleOpen = async () => {
  initialFocusedElement.value = document.activeElement
  await nextTick()
  try {
    setTimeout(() => {
      formRef.value && formRef.value.focus({ preventScroll: true })
    }, 100)
  } catch {
    // ignore
  }
}

const handleKeydown = () => {
  keywordTriggerRef.value?.click()
}

const handleHide = () => {
  isPopoverOpen.value = false
  const el = initialFocusedElement.value || keywordTriggerRef.value
  try {
    el?.focus?.({ preventScroll: true })
  } catch {
    // ignore
  }
  if (props.autoClose) {
    emit('hide')
    searchTerm.value = ''
  }
}

const show = () => {
  setTimeout(() => {
    popoverRef.value?.show()
  }, 250)
}

const handleKeywordSelected = (keyword) => {
  emit('selected', keyword)
}

const handleClose = () => {
  const wasOpen = isPopoverOpen.value
  isPopoverOpen.value = false
  if (wasOpen) {
    emit('hide')
    searchTerm.value = ''
  }
}

defineExpose({ handleClose, hide: handleHide, show })
</script>

<style lang="less">
.keyword-trigger {
  position: absolute;
  top: -22px;
  right: 2px;
  line-height: 0;
  z-index: 1;
}
.keyword-popover {
  .@{ant-prefix}-popover-inner {
    display: flex;
    flex-direction: column;
    max-height: 500px;
  }
  .@{ant-prefix}-popover-inner-content {
    width: 500px;
    padding: 0;
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
  }
}
</style>
