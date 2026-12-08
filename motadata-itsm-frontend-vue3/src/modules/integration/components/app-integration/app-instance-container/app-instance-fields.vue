<template>
  <MRow class="flex-1">
    <template v-for="field in fields" :key="field.name">
      <MCol v-if="field.fieldDataType === 'list' && fieldRules(field).show" :size="6">
        <MRow :gutter="0">
          <MCol>
            <FlotoFormItem
              :label="field.displayName"
              :model-value="getValue(field)"
              :rules="validationRules(field)"
            >
              <FlotoDropdownPicker
                :model-value="getValue(field)"
                as-input
                :allow-clear="false"
                :options="
                  (field.possibleValues || []).map((o) => ({
                    text: o,
                    key: String(o),
                  }))
                "
                @update:model-value="($event) => handleChange($event, field)"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <MCol v-else-if="field.fieldDataType === 'radio' && fieldRules(field).show" :size="6">
        <MRow :gutter="0">
          <MCol>
            <FlotoFormItem
              :label="field.displayName"
              :model-value="getValue(field)"
              :rules="validationRules(field)"
            >
              <MRadioGroup
                :model-value="getValue(field)"
                :options="
                  (field.optionList || []).map((o) => ({
                    text: o,
                    key: String(o),
                    value: String(o),
                  }))
                "
                @update:model-value="($event) => handleChange($event, field)"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <MCol v-else-if="field.fieldDataType === 'boolean' && fieldRules(field).show" :size="6">
        <MRow :gutter="0">
          <MCol>
            <FlotoFormItem
              :label="field.displayName"
              :model-value="getValue(field)"
              :rules="validationRules(field)"
            >
              <MSwitch
                :checked="getValue(field)"
                size="small"
                class="mr-2"
                @change="($event) => handleChange($event, field)"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <MCol v-else-if="field.fieldDataType === 'password' && fieldRules(field).show" :size="6">
        <MRow :gutter="0">
          <MCol>
            <FlotoFormItem
              :label="field.displayName"
              :model-value="getValue(field)"
              :rules="validationRules(field)"
            >
              <PasswordInput
                :model-value="getValue(field)"
                :enabled-encryption="false"
                @update:model-value="($event) => handleChange($event, field)"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <MCol v-else-if="field.fieldDataType === 'textarea' && fieldRules(field).show" :size="6">
        <MRow :gutter="0">
          <MCol>
            <FlotoFormItem
              :rules="validationRules(field)"
              :label="field.displayName"
              :model-value="getValue(field)"
              type="textarea"
              :rows="1"
              @update:model-value="($event) => handleChange($event, field)"
            />
          </MCol>
        </MRow>
      </MCol>
      <MCol v-else-if="fieldRules(field).show" :size="6">
        <MRow :gutter="0">
          <MCol>
            <FlotoFormItem
              :rules="validationRules(field)"
              :label="field.displayName"
              :model-value="getValue(field)"
              @update:model-value="($event) => handleChange($event, field)"
            />
          </MCol>
        </MRow>
      </MCol>
    </template>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'AppInstanceFields' })

import PasswordInput from '@components/password-input.vue'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fields: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

function handleChange(value, field) {
  emit('update:modelValue', { [field.name]: value })
}

function getValue(field) {
  return props.modelValue[field.name]
}

function fieldRules(field) {
  const rule = {
    show: true,
    disable: false,
    mandate: false,
  }
  if (field.conditions) {
    field.conditions.forEach((c) => {
      if (c.action === 'show') {
        rule.show = false
        if (`${props.modelValue[c.fieldName]}` === `${c.fieldValue}`) {
          rule.show = true
        }
      }
      if (c.action === 'required') {
        rule.mandate = false
        if (`${props.modelValue[c.fieldName]}` === `${c.fieldValue}`) {
          rule.mandate = true
        }
      }
      if (c.action === 'disable') {
        rule.disable = false
        if (`${props.modelValue[c.fieldName]}` === `${c.fieldValue}`) {
          rule.disable = true
        }
      }
    })
  }
  return rule
}

function validationRules(field) {
  const rules = {}
  rules.required = fieldRules(field).mandate || field.requires
  return rules
}
</script>
