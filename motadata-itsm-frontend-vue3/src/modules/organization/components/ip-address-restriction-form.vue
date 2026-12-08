<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow :gutter="0">
      <MCol>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="name-input"
              v-model="formData.name"
              :placeholder="t('name')"
              rules="required|short_text"
              :label="t('name')"
            />
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="12">
            <FlotoFormItem
              id="ip-address-restriction-type-input"
              v-model="formData.ipAddressRestrictionType"
              :label="__t('ip_address_restriction_type')"
              rules="required"
            >
              <MRadioGroup
                v-model="formData.ipAddressRestrictionType"
                as-button
                :options="ipAddressRestrictionTypeOptions"
                :disabled="Boolean(formData.id)"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="12">
            <FlotoFormItem
              id="ip-range-type-input"
              v-model="formData.ipRangeType"
              :label="tc('ip_range_type')"
              rules="required"
            >
              <MRadioGroup
                v-model="formData.ipRangeType"
                as-button
                :options="ipRangeTypeOptions"
                :disabled="Boolean(formData.id)"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="formData.ipRangeType === 'specific_range'">
          <MCol :size="6">
            <FlotoFormItem
              id="ip-range-start-input"
              v-model="formData.ipRangeStart"
              :placeholder="__t('ip_placeholder')"
              rules="required|ip"
              :label="__t('ip_range_start')"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="ip-range-end-input"
              v-model="formData.ipRangeEnd"
              :placeholder="__t('ip_placeholder')"
              :rules="{
                required: true,
                ip: true,
                ip_range: formData.ipRangeStart,
              }"
              :label="__t('ip_range_end')"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <CommaSeparatedIpAddress
              v-if="formData.ipRangeType === 'comma_separated_ips'"
              id="ip-list-input"
              v-model="formData.ipList"
              rules="required"
              :label="__t('ip_addresses')"
              :placeholder="__t('comma_separated_ip_palaceholder')"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              :label="`${__t('allowed_user_type')}`"
              v-model="formData.restrictedUserType"
              rules="required"
            >
              <FlotoDropdownPicker
                v-model="formData.restrictedUserType"
                as-input
                :placeholder="tc('select_value')"
                :options="restrictedUserTypeOptions"
              />
              <p class="text-neutral-light text-sm mb-0 mt-1">
                {{ __t('allowed_user_type_help_text') }}
              </p>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              :placeholder="t('description')"
              rules="description"
              :label="t('description')"
              type="textarea"
              :rows="5"
            />
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import {
  ipRangeTypeOptions as getIpRangeTypeOptions,
  ipAddressRestrictionTypeOptions as getIpAddressRestrictionTypeOptions,
  restrictedUserTypeOptions as getRestrictedUserTypeOptions,
} from '../helpers/option-map'
import CommaSeparatedIpAddress from '@components/comma-separated-ip-address.vue'

defineOptions({ name: 'IpAddressRestrictionForm' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t, tc, __t } = useI18n()

const ipRangeTypeOptions = getIpRangeTypeOptions()
const ipAddressRestrictionTypeOptions = getIpAddressRestrictionTypeOptions()
const restrictedUserTypeOptions = getRestrictedUserTypeOptions()
</script>
