<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size class="px-2">
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="from-ip-input"
            v-model="formData.fromIp"
            :label="t('from_ip')"
            :placeholder="t('from_ip')"
            rules="required|ip"
          />
        </MCol>

        <MCol :size="6">
          <FlotoFormItem
            id="to-ip-input"
            v-model="formData.toIp"
            :label="t('to_ip')"
            :placeholder="t('to_ip')"
            :rules="{
              required: true,
              ip: true,
            }"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="location-id-picker"
            :model-value="formData.locationId"
            :label="tc('location')"
            rules="required"
          >
            <FlotoLocationPicker
              v-model="formData.locationId"
              :placeholder="tc('select')"
              :as-input="true"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'IpRangeLocationForm' })

const { t, tc } = useI18n()

defineProps({
  formData: { type: Object, required: true },
})
</script>
