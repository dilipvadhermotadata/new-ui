<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <FlotoScrollView>
      <div class="flex flex-col flex-1">
        <MRow>
          <MCol :size="6">
            <FlotoForm layout="vertical" @submit="handleSubmit">
              <MRow>
                <MCol :size="6">
                  <FlotoFormItem
                    id="policy-picker"
                    v-model="passwordPolicy"
                    rules="required|nonzero"
                    :label="tc('password_policy')"
                  >
                    <FlotoDropdownPicker
                      v-model="passwordPolicy"
                      searchable
                      as-input
                      :allow-clear="false"
                      :options="passwordPolicies"
                      @change="handleChangePasswordPolicy"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="6">
                  <FlotoFormItem
                    id="min-length-input"
                    v-model="formData.minLength"
                    type="number"
                    :precision="0"
                    :min="((inputAttrs[formData.systemName] || {}).minLength || {}).min"
                    :rules="((inputAttrs[formData.systemName] || {}).minLength || {}).rules"
                    :disabled="((inputAttrs[formData.systemName] || {}).minLength || {}).disabled"
                    :label="__t('password_min_length')"
                    :placeholder="__t('password_min_length')"
                  />
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="6">
                  <FlotoFormItem
                    id="min-upper-case-input"
                    v-model="formData.minUpperCaseLength"
                    type="number"
                    :precision="0"
                    :min="((inputAttrs[formData.systemName] || {}).minUpperCaseLength || {}).min"
                    :rules="
                      ((inputAttrs[formData.systemName] || {}).minUpperCaseLength || {}).rules
                    "
                    :disabled="
                      ((inputAttrs[formData.systemName] || {}).minUpperCaseLength || {}).disabled
                    "
                    :label="__t('minimum_upper_case_character')"
                    :placeholder="__t('minimum_upper_case_character')"
                  />
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="6">
                  <FlotoFormItem
                    id="min-lower-case-input"
                    v-model="formData.minLowerCaseLength"
                    type="number"
                    :precision="0"
                    :min="((inputAttrs[formData.systemName] || {}).minLowerCaseLength || {}).min"
                    :rules="
                      ((inputAttrs[formData.systemName] || {}).minLowerCaseLength || {}).rules
                    "
                    :disabled="
                      ((inputAttrs[formData.systemName] || {}).minLowerCaseLength || {}).disabled
                    "
                    :label="__t('minimum_lower_case_character')"
                    :placeholder="__t('minimum_lower_case_character')"
                  />
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="6">
                  <FlotoFormItem
                    id="min-numeric-character-input"
                    v-model="formData.minNumericCharacterLength"
                    type="number"
                    :precision="0"
                    :min="
                      ((inputAttrs[formData.systemName] || {}).minNumericCharacterLength || {}).min
                    "
                    :rules="
                      ((inputAttrs[formData.systemName] || {}).minNumericCharacterLength || {})
                        .rules
                    "
                    :disabled="
                      ((inputAttrs[formData.systemName] || {}).minNumericCharacterLength || {})
                        .disabled
                    "
                    :label="__t('minimum_numeric_character')"
                    :placeholder="__t('minimum_numeric_character')"
                  />
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="6">
                  <FlotoFormItem
                    id="min-special-character-input"
                    v-model="formData.minSpecialCharacterLength"
                    type="number"
                    :precision="0"
                    :min="
                      ((inputAttrs[formData.systemName] || {}).minSpecialCharacterLength || {}).min
                    "
                    :rules="
                      ((inputAttrs[formData.systemName] || {}).minSpecialCharacterLength || {})
                        .rules
                    "
                    :disabled="
                      ((inputAttrs[formData.systemName] || {}).minSpecialCharacterLength || {})
                        .disabled
                    "
                    :label="__t('minimum_special_character')"
                    :placeholder="__t('minimum_special_character')"
                  />
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="6">
                  <FlotoFormItem id="password-expiry-picker" :label="__t('password_expiry')">
                    <FlotoDropdownPicker
                      v-model="formData.expiryDays"
                      :allow-clear="false"
                      as-input
                      :options="expiryOption"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="10">
                  <FlotoFormItem
                    id="do-not-allow-users-to-use-previous-passwords"
                    :label="__t('do_not_allow_users_to_use_previous_passwords')"
                  >
                    <MSwitch
                      :checked="formData.doNotallowUserToUsePreviousPassword"
                      :size="switchSize"
                      @change="formData.doNotallowUserToUsePreviousPassword = $event"
                    />
                  </FlotoFormItem>
                </MCol>
                <MCol :size="10">
                  <FlotoFormItem
                    v-if="formData.doNotallowUserToUsePreviousPassword"
                    v-model="formData.previousPassword"
                    rules="max_value:5|min_value:1|nonzero"
                    :label="__t('previous_passwords')"
                  >
                    <MInputGroup compact class="input-group-container">
                      <div class="flex-1">
                        <MInputNumber
                          id="previous-passwords"
                          v-model="formData.previousPassword"
                          type="number"
                          :min="1"
                          :max="5"
                          :precision="0"
                        />
                      </div>
                    </MInputGroup>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow>
                <MCol :size="10">
                  <FlotoFormItem
                    id="cannot-be-same-as-username"
                    :label="__t('cannot_be_same_as_username')"
                  >
                    <MSwitch
                      :checked="formData.restrictSameASUsername"
                      :size="switchSize"
                      :disabled="formData.systemName !== 'Custom'"
                      @change="formData.restrictSameASUsername = $event"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <template #submit>
                <div class="flex justify-end">
                  <MButton id="update-btn" type="submit" :loading="processing">
                    {{ t('update') }}
                  </MButton>
                  <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')">
                    <MButton class="mr-2" variant="default">
                      {{ t('cancel') }}
                    </MButton>
                  </FlotoLink>
                </div>
              </template>
            </FlotoForm>
            <MDivider />
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <span class="ml-1 action-menu-text"> {{ __t('password_policy_warning') }}</span>
          </MCol>
        </MRow>
      </div>
    </FlotoScrollView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import {
  passwordPolicyInputAttrs,
  getPasswordPolicyApi,
  upadatePasswordPolicyApi,
  passwordPolicySearchByQualApi,
} from '../password-policy-api'

defineOptions({ name: 'PasswordPolicyForm' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const inputAttrs = passwordPolicyInputAttrs()

const loading = ref(true)
const processing = ref(false)
const formData = reactive({})
const passwordPolicies = ref([])
const passwordPolicy = ref(undefined)

const expiryOption = computed(() => {
  const options = [
    { text: __t('every_15_days'), key: 'every_15_days' },
    { text: __t('every_30_days'), key: 'every_30_days' },
    { text: __t('every_60_days'), key: 'every_60_days' },
    { text: __t('every_90_days'), key: 'every_90_days' },
  ]
  if (formData.systemName === 'Custom') {
    return [{ text: __t('never'), key: 'never' }].concat(options)
  }
  return options
})

getPasswordPolicies()
getPasswordPolicyApi().then((data) => {
  Object.assign(formData, data)
  passwordPolicy.value = data.id
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  upadatePasswordPolicyApi({ ...formData, enabled: true }).finally(() => (processing.value = false))
}

function getPasswordPolicies() {
  passwordPolicySearchByQualApi().then((data) => {
    passwordPolicies.value = data.items
  })
}

function handleChangePasswordPolicy(policyId) {
  const found = passwordPolicies.value.find((p) => p.id === policyId)
  if (found) Object.assign(formData, found)
}
</script>
