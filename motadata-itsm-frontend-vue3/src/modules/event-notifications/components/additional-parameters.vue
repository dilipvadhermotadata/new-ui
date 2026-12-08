<template>
  <FlotoFormItem :label="supportedData ? tc('http_parameters') : tc('http_headers')">
    <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-2 p-2">
      <MultipleFormItems
        v-model="additionalParameters"
        button-size="small"
        :show-icon="false"
        :add-btn-text="supportedData ? t('add_http_parameters') : t('add_http_headers')"
      >
        <template #add-item="{ add }">
          <div class="mt-2">
            <FlotoAnchorLink
              :aria-label="supportedData ? t('add_http_parameters') : t('add_http_headers')"
              class="flex items-center"
              @click="add"
            >
              <MIcon name="plus-circle" class="mx-1" />
              {{ supportedData ? t('add_http_parameters') : t('add_http_headers') }}
            </FlotoAnchorLink>
          </div>
        </template>
        <template #default="{ item, remove, add, update }">
          <MRow :gutter="0">
            <MCol :size="6">
              <div>
                <FlotoFormItem
                  id="key-input"
                  v-model="item.key"
                  :label="tc('key')"
                  :vid="`${item.guid}-key`"
                  rules="required|nonzero"
                />
              </div>
            </MCol>
            <MCol :size="6" class="!flex !items-center">
              <FlotoFormItem
                :id="`parametervalue-${item.guid}`"
                v-model="item.value"
                :label="tc('value')"
                :vid="`${item.guid}-value`"
                class="flex-1 ml-2"
                rules="required|nonzero"
                style="position: relative"
              >
                <template v-if="supportedData" #before-input>
                  <KeywordSelector
                    ref="requestJsonKeywordPopup"
                    :module-name="moduleName"
                    placement="topRight"
                    :available-keywords="supportedData"
                    @selected="($event) => insertKeywordForParameterValue($event, update, item)"
                    @hide="parameterValueKeywordSelectorHide(item)"
                  >
                    <a
                      ref="anchorLinkRef"
                      tabindex="0"
                      role="button"
                      :aria-label="t('insert_placeholder')"
                      class="keyword-trigger"
                      @keydown="handleKeyDown"
                    >
                      <small>
                        {{ t('insert_placeholder') }}
                      </small>
                    </a>
                  </KeywordSelector>
                </template>
              </FlotoFormItem>
              <div class="ml-2 mt-6">
                <FlotoAnchorLink :aria-label="t('delete')" @click="remove">
                  <MTooltip>
                    <template #trigger>
                      <MIcon name="trash-alt" class="text-secondary-red" />
                    </template>
                    {{ t('delete') }}
                  </MTooltip>
                </FlotoAnchorLink>
              </div>
            </MCol>
          </MRow>
        </template>
      </MultipleFormItems>
    </div>
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { keyEvents } from '@/utils/keyevents'

defineOptions({ name: 'AdditionalParameters' })

const props = defineProps({
  supportedData: { type: Object, default: undefined },
  moduleName: { type: String, required: true },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const rootRef = ref(null)
const anchorLinkRef = ref(null)

const additionalParameters = computed({
  get() {
    return props.modelValue || []
  },
  set(val) {
    emit('update:modelValue', val || [])
  },
})

function handleKeyDown($event) {
  const buttonRef = anchorLinkRef.value
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef) {
        buttonRef.click()
      }
    }
  }
}

function insertKeywordForParameterValue(keyword, updateFn, item) {
  let input = document.getElementById(`parametervalue-${item.guid}`)?.querySelector('input')
  if (!input) return
  const currentSelection = input.selectionStart
  const subject = `${input.value.substring(0, currentSelection)} ${
    keyword.keyword
  } ${input.value.substring(currentSelection)}`
  updateFn({ value: subject })
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function parameterValueKeywordSelectorHide(item) {
  let input = document.getElementById(`parametervalue-${item.guid}`)?.querySelector('input')
  if (!input) return
  input.focus()
}
</script>
