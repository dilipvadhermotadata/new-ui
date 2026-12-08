<template>
  <div class="flex flex-col">
    <FlotoFormItem
      v-if="takeSms"
      :label="tc('contact_no')"
      :vid="`${guid}-contactNumber`"
      :rules="smsValidation"
      class="relative"
      :model-value="contactNumbers"
    >
      <MultipleSelectorComboInput
        v-model="contactNumbers"
        :label="tc('contact_no')"
        input-type="sms"
        is-array
        value-type="string"
      >
        <template v-slot:direct="{ item, update }">
          <FlotoTagsPicker
            :model-value="Array.isArray(item.value) ? item.value : []"
            type="sms"
            class="my-1! gap-y-1!"
            @update:model-value="(value) => update({ value: value || [] })"
          >
            <template v-slot:external-add-btn>
              <KeywordSelector
                v-if="moduleName"
                :ref="(el) => (contactNoKeywordPopupRefs[item.guid] = el)"
                only-contact-no-placeholder
                :available-keywords="availableKeywords"
                :module-name="moduleName"
                :sub-module-name="subModuleName"
                :placement="keywordPlacement"
                @selected="(keyword) => insertKeywordForContactNo(keyword, item, update)"
                @is-open="(isOpen) => contactNoKeywordPopupIsOpen(isOpen, item.guid)"
              >
                <MTag
                  tabindex="0"
                  role="button"
                  variant="default"
                  :closable="false"
                  :aria-label="t('add_contact_no_placeholder')"
                  class="my-1!"
                  @keydown="handleKeyDown"
                >
                  <MIcon name="plus" size="sm" />
                  {{ t('add_contact_no_placeholder') }}
                </MTag>
              </KeywordSelector>
            </template>
          </FlotoTagsPicker>
        </template>
        <template v-slot:reference="{ item, update }">
          <ReferenceFieldSelector
            :model-value="item.value"
            is-array
            skip-array-type-check
            value-type="string"
            :drawer-title="t('select_contact_no')"
            @update:model-value="(value) => update({ value })"
          />
        </template>
      </MultipleSelectorComboInput>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="takeTechnicianGroup"
      id="technician-group-picker"
      :label="tc('technician_group')"
      :vid="`${guid}-technicianGroups`"
      :model-value="technicianGroups"
    >
      <div class="flex flex-1">
        <SelectorCombo
          v-model="technicianGroups"
          :value-origin-type="technicianGroupsValueOriginType"
          :hidden-types="['expression']"
          class="w-full"
          @update:valueOriginType="setTechnicianGroupsValueOriginType"
        >
          <template v-slot:direct>
            <FlotoTechnicianGroupPicker
              v-model="technicianGroups"
              class="group-picker"
              as-input
              multiple
            />
          </template>
          <template v-slot:reference>
            <ReferenceFieldSelector
              v-model="technicianGroups"
              :placeholder="tc('select')"
              is-array
              skip-array-type-check
              value-type="long"
              input-type="technician_group"
              :drawer-title="t('select_technician_group')"
            />
          </template>
        </SelectorCombo>
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="useSmsContent"
      id="smsContent"
      v-model="content"
      rules="required"
      :label="tc('content')"
      :vid="`${guid}-content`"
      :rows="8"
      :placeholder="tc('content')"
      type="textarea"
      :style="smsContentStyle"
      class="relative"
    >
      <template v-slot:before-input>
        <KeywordSelector
          v-if="moduleName"
          ref="contentKeywordPopupRef"
          :class="isNotification ? 'keyword-style' : ''"
          :available-keywords="availableKeywords"
          :module-name="moduleName"
          :sub-module-name="subModuleName"
          :placement="keywordPlacement"
          @selected="insertKeywordForContent"
          @hide="contentKeywordSelectorHide"
          @is-open="contentKeywordPopupIsOpen"
        >
          <a
            tabindex="0"
            role="button"
            :aria-label="t('insert_placeholder')"
            class="keyword-trigger keyword-trigger-new"
            @keydown="handleKeyDown"
          >
            <small> {{ t('insert_placeholder') }} </small>
          </a>
        </KeywordSelector>
      </template>
    </FlotoFormItem>
    <div>
      <FlotoFormItem v-if="showCount" :label="t('character_count')">
        <MBadge
          :overflow-count="999"
          :color="'#108ee9'"
          show-zero
          :count="content.length ? content.length : 0"
          class="mr-1"
        >
          &nbsp; &nbsp;
        </MBadge>
      </FlotoFormItem>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, inject, onMounted } from 'vue'
import { useModelFields } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import { generateId } from '@utils/id'
import { keyEvents } from '@utils/keyevents'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import SelectorCombo from '../../selector-combo.vue'
import MultipleSelectorComboInput from '../multiple-selector-combo-input.vue'
import { inferReferenceOrigin } from '../../../helpers/value-origin'

defineOptions({ name: 'SmsActionInput' })

const canvasContext = inject('canvasContext')

// On-demand: load picker data needed by this form
onMounted(() => {
  if (canvasContext?.ensurePickerData) {
    canvasContext.ensurePickerData(['technicianGroup'])
  }
})

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  takeSms: { type: Boolean, default: false },
  takeTechnicianGroup: { type: Boolean, default: false },
  showCount: { type: Boolean, default: false },
  isNotification: { type: Boolean, default: false },
  useSmsContent: { type: Boolean, required: true },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomLeft' },
  smsContentStyle: { type: Object, default: undefined },
  availableKeywords: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()

// keyed by contact-number row guid — one keyword popup per direct row
const contactNoKeywordPopupRefs = {}
const contentKeywordPopupRef = ref(null)

const technicianGroupsValueOriginType = computed(() => {
  const valueData = props.modelValue || {}
  return inferReferenceOrigin(valueData.technicianGroups, valueData.technicianGroupsValueOriginType)
})

function setTechnicianGroupsValueOriginType(type) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    technicianGroupsValueOriginType: type,
  })
}

const smsValidation = computed(() => {
  const required = !props.takeTechnicianGroup || (technicianGroups.value || []).length === 0
  return { required, required_collection: required, max: 15 }
})

// contact-number rows: [{ guid, value, valueOriginType }]. Direct rows hold an array
// of numbers/placeholders; reference rows hold a $.Reference string. A legacy flat
// array is split into rows by the $. prefix on read.
const contactNumbers = computed({
  get() {
    const value = (props.modelValue || {}).contactNumber
    if (Array.isArray(value) && value.length > 0 && value[0]?.guid) {
      return value
    }
    const list = Array.isArray(value) ? value : value ? [value] : []
    const isReference = (v) => typeof v === 'string' && v.startsWith('$.')
    const directValues = list.filter((v) => !isReference(v))
    const rows = directValues.length
      ? [{ guid: generateId(), value: directValues, valueOriginType: 'direct' }]
      : []
    list.filter(isReference).forEach((reference) => {
      rows.push({ guid: generateId(), value: reference, valueOriginType: 'reference' })
    })
    return rows.length > 0 ? rows : [{ guid: generateId(), value: [], valueOriginType: 'direct' }]
  },
  set(rows) {
    emit('update:modelValue', { ...(props.modelValue || {}), contactNumber: rows || [] })
  },
})

const { technicianGroups, content } = useModelFields(props, emit, [
  'technicianGroups',
  ['content', { fallback: '' }],
])

function handleKeyDown($event) {
  if ($event instanceof KeyboardEvent && $event.key === keyEvents.SPACE) {
    $event.preventDefault()
    $event.currentTarget?.click()
  }
}

function insertKeywordForContactNo(keyword, item, update) {
  const current = Array.isArray(item.value) ? item.value : []
  if (current.indexOf(keyword.keyword) === -1) {
    update({ value: [...current, keyword.keyword] })
  }
  contactNoKeywordPopupRefs[item.guid]?.hide()
}

function closeContactNoKeywordPopups(exceptGuid) {
  Object.keys(contactNoKeywordPopupRefs).forEach((guid) => {
    if (guid !== exceptGuid) {
      contactNoKeywordPopupRefs[guid]?.handleClose()
    }
  })
}

function insertKeywordForContent(keyword) {
  const input = document.getElementById('smsContent')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  const before = (input.value || '').substring(0, currentSelection)
  const after = (input.value || '').substring(currentSelection)
  const lastChar = before.slice(-1)
  const insertText = `${lastChar && !/\s/.test(lastChar) ? ' ' : ''}${keyword.keyword}`
  content.value = `${before}${insertText}${after}`

  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + insertText.length
  })
}

function contentKeywordSelectorHide() {
  const input = document.getElementById('smsContent')?.querySelector('textarea')
  if (input) input.focus()
}

function contentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    closeContactNoKeywordPopups()
  }
}

function contactNoKeywordPopupIsOpen(isOpen, guid) {
  if (isOpen) {
    contentKeywordPopupRef.value?.handleClose()
    closeContactNoKeywordPopups(guid)
  }
}
</script>
