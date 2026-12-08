<template>
  <div class="flex flex-col email-action-input">
    <div v-if="useEmailNotificationTemplate && useEmailContent" class="flex justify-end mb-1">
      <EmailNotificationPicker
        :module-name="moduleName"
        :service-catalog-id="parentId"
        @selected="handleSelectedEmailNotification"
      >
        <template v-slot:trigger="{ toggle }">
          <MButton variant="transparent" :aria-label="t('insert_from_template')" @click="toggle">
            {{ t('insert_from_template') }}
          </MButton>
        </template>
      </EmailNotificationPicker>
    </div>
    <!-- Body: everything below "Insert from template" wraps in a 12px-padded card. -->
    <div class="flex flex-col p-3 !bg-[var(--dashboard-background)]">
      <FlotoFormItem
        v-if="useEmail"
        :label="tc('contact_no')"
        :vid="`${guid}-contact-no`"
        :rules="contactNumberValidation"
        class="relative"
        :model-value="notifyNumbers"
      >
        <SelectorCombo
          v-model="notifyNumbers"
          :value-origin-type="notifyNumbersValueOriginType"
          :hidden-types="['expression']"
          class="w-full"
          @update:value-origin-type="notifyNumbersValueOriginType = $event"
        >
          <template v-slot:direct>
            <FlotoTagsPicker
              v-model="notifyNumbers"
              class="tag-input-container"
              type="contact_number"
            />
          </template>
          <template v-slot:reference>
            <ReferenceFieldSelector
              v-model="notifyNumbers"
              is-array
              skip-array-type-check
              value-type="string"
              :drawer-title="t('select_contact_no')"
            />
          </template>
        </SelectorCombo>
      </FlotoFormItem>
      <FlotoFormItem
        v-if="useTechnicianGroup"
        id="technician-group-picker"
        :label="tc('technician_group')"
        :vid="`${guid}-groupIds`"
        :rules="technicianGroupValidation"
        :model-value="groupIds"
      >
        <div class="flex flex-1">
          <SelectorCombo
            v-model="groupIds"
            :value-origin-type="groupIdsValueOriginType"
            :hidden-types="['expression']"
            class="w-full"
            @update:value-origin-type="groupIdsValueOriginType = $event"
          >
            <template v-slot:direct>
              <FlotoTechnicianGroupPicker
                v-model="groupIds"
                class="group-picker"
                :style="{ flex: '1 1 70%' }"
                as-input
                multiple
              />
            </template>
            <template v-slot:reference>
              <ReferenceFieldSelector
                v-model="groupIds"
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
        v-model="whatsAppTemplateName"
        id="placeholder-configure"
        :label="t('template_name')"
      />

      <FlotoFormItem
        v-if="useEmailContent"
        id="whatsappcontentinput"
        :key="whatsAppContentRenderCount"
        v-model="whatsAppContent"
        :label="t('content')"
        :vid="`${guid}-whats-app-content`"
        :rows="4"
        rules="required"
        :placeholder="t('content')"
        :style="emailContentStyle"
        type="textarea"
      >
        <template v-slot:before-input>
          <KeywordSelector
            ref="whatsAppContentKeywordPopupRef"
            :available-keywords="availableKeywords"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :placement="keywordPlacement"
            @selected="insertKeywordForWhatsAppContent"
            @hide="whatsAppContentKeywordSelectorHide"
          />
        </template>
      </FlotoFormItem>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useModelFields } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import EmailNotificationPicker from '@components/data-picker/email-notification-picker.vue'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import { inferReferenceOrigin } from '../../../helpers/value-origin'
import SelectorCombo from '../../selector-combo.vue'

defineOptions({ name: 'WhatsAppActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomRight' },
  emailContentStyle: { type: Object, default: undefined },
  availableKeywords: { type: Object, default: undefined },
  parentId: { type: Number, default: undefined },
  useEmailNotificationTemplate: { type: Boolean, default: true },
  useEmail: { type: Boolean, default: false },
  useTechnicianGroup: { type: Boolean, default: false },
  showLabels: { type: Boolean, default: true },
  useEmailContent: { type: Boolean, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()
const whatsAppContentRenderCount = ref(1)
const whatsAppContentKeywordPopupRef = ref(null)

const notifyNumbersValueOriginType = computed({
  get() {
    const valueData = props.modelValue || {}
    return inferReferenceOrigin(valueData.notifyNumbers, valueData.notifyNumbersValueOriginType)
  },
  set(type) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      notifyNumbersValueOriginType: type,
    })
  },
})

const groupIdsValueOriginType = computed({
  get() {
    const valueData = props.modelValue || {}
    return inferReferenceOrigin(valueData.groupIds, valueData.groupIdsValueOriginType)
  },
  set(type) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      groupIdsValueOriginType: type,
    })
  },
})

// Same reason as google-chat's emails: the rule would test the whole array.
// FlotoTagsPicker (type="contact_number") validates each number as it is entered.
const contactNumberValidation = computed(() => {
  const rules = { required: false }
  if ((groupIds.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const technicianGroupValidation = computed(() => {
  const rules = { required: false }
  if ((notifyNumbers.value || []).length === 0) {
    rules.required = true
  }
  return rules
})

const { notifyNumbers, groupIds, whatsAppContent, whatsAppTemplateName } = useModelFields(
  props,
  emit,
  ['notifyNumbers', 'groupIds', 'whatsAppContent', 'whatsAppTemplateName']
)

function insertKeywordForWhatsAppContent(keyword) {
  let input = document.getElementById('whatsappcontentinput')?.querySelector('textarea')
  if (!input) return
  const currentSelection = input.selectionStart
  whatsAppContent.value = `${(input.value || '').substring(
    0,
    currentSelection
  )} ${keyword.keyword} ${(input.value || '').substring(currentSelection)}`
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function whatsAppContentKeywordSelectorHide() {
  let input = document.getElementById('whatsappcontentinput')?.querySelector('textarea')
  if (!input) return
  input.focus()
}

function handleSelectedEmailNotification(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    whatsAppContent: item.whatsAppContent,
    // Clear when the picked template has no name so the previous one doesn't linger.
    whatsAppTemplateName: item.whatsAppTemplateName || '',
  })
  whatsAppContentRenderCount.value++
}
</script>
