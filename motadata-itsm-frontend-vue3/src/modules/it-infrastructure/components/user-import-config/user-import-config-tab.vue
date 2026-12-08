<template>
  <MRow>
    <MCol :size="12">
      <MRow>
        <MCol v-for="field in fields" :key="field.key" :size="6">
          <FlotoFormItem
            v-if="field.inputType === 'text' && isValidField(field)"
            :id="field.name"
            v-model="formData[field.paramName]"
            :placeholder="field.name"
            :label="field.name"
            :rules="validationRules(field)"
          >
            <template v-slot:after-input>
              <span v-if="isValidField(field, true)" class="my-4">
                {{ tc('domain_url_info') }}
                <span> </span>
              </span>
            </template>
          </FlotoFormItem>
          <FlotoFormItem v-if="field.inputType === 'switch'" :id="field.name">
            <template v-if="field.paramName === 'domainFilterEnabled'" v-slot:label>
              <div class="mb-1 flex domain-selector">
                <label :for="field.name">
                  {{ field.name }}
                </label>
                <MTooltip>
                  <template v-slot:trigger>
                    <MIcon class="text-primary mx-2" name="info-circle" size="lg" />
                  </template>
                  {{ tc('domain_switch_info') }}
                </MTooltip>
              </div>
            </template>
            <MSwitch
              :checked="formData[field.paramName]"
              size="small"
              class="mr-2"
              @change="formData[field.paramName] = $event"
            />
          </FlotoFormItem>
          <FlotoFormItem v-if="field.inputType === 'tags'" id="emails-picker" :label="field.name">
            <FlotoTagsPicker
              :id="field.name"
              v-model="formData[field.paramName]"
              class="my-1"
              type="email"
              :placeholder="field.name"
              :title="field.name"
              :rules="validationRules(field)"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { ssoconfigFieldMap } from '../../helpers/user-import-configuration-field-map'

defineOptions({ name: 'UserImportConfigTab' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { tc } = useI18n()

const fieldMap = ssoconfigFieldMap()

const fields = computed(() => {
  return (fieldMap[props.formData.ssoProvider] || {}).fields
})

function isValidField(field, isAfterInput = false) {
  const isGoogleWorkspace = props.formData.ssoProvider === 'google_workspace'
  const isDomainURL = field.paramName === 'tenantId'
  const isDomainSwitchEnabled = !!props.formData['domainFilterEnabled']

  if (isAfterInput) {
    return isGoogleWorkspace && isDomainURL && isDomainSwitchEnabled
  }

  return !(isGoogleWorkspace && isDomainURL && !isDomainSwitchEnabled)
}

function validationRules(field) {
  let rules = {}
  if (field.inputType === 'text') {
    if (field.paramName === 'groupFilter') {
      rules.required = false
    } else {
      rules.max = 255
      rules.required = true
    }
  }
  if (field.inputType === 'tags') {
    rules.required = true
  }
  if (field.rules) {
    rules = {
      ...rules,
      ...field.rules,
    }
  }
  return rules
}
</script>

<style lang="less" scoped>
.domain-selector {
  label {
    color: var(--neutral-regular);
  }
}
</style>
