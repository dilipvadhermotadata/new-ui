<template>
  <MRow>
    <MCol :size="8">
      <FlotoForm v-if="isEditing" layout="vertical" @submit="handleSubmit">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="primary-dns-input"
              v-model="formData.primaryDns"
              rules="required"
              :label="__t('primary_dns')"
              :placeholder="__t('primary_dns')"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="secondary-dns-input"
              v-model="formData.secondaryDns"
              :label="__t('secondary_dns')"
              :placeholder="__t('secondary_dns')"
            />
          </MCol>
        </MRow>
        <MDivider />
        <template #submit>
          <div class="text-right">
            <MButton id="update-btn" type="submit" :loading="processing">
              {{ t('update') }}
            </MButton>
            <MButton id="cancel-btn" variant="default" @click="cancelEditing">
              {{ t('cancel') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
      <div v-else class="p-4 bg-gradient bordered border-neutral-light rounded">
        <MRow>
          <MCol
            :size="12"
            class="mb-2 !flex flex-1 justify-end"
            :style="isRtl ? { marginRight: 'auto' } : { marginLeft: 'auto' }"
          >
            <FlotoAnchorLink :aria-label="t('edit')" class="text-neutral" @click="isEditing = true">
              <MTooltip>
                <template #trigger>
                  <MIcon name="pencil" class="text-light" size="lg" />
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoAnchorLink>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItemReadOnly :label="__t('primary_dns')">
              {{ defaultValue.primaryDns || '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6">
            <FlotoFormItemReadOnly :label="__t('secondary_dns')">
              {{ defaultValue.secondaryDns || '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
        </MRow>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { getDnsConfigurationApi, updateDnsConfigurationApi } from '../../api/dns-configuration-api'

defineOptions({ name: 'DNSConfiguration' })

const { t, __t } = useI18n()
const { isRtl } = useAuthComputed()

const processing = ref(false)
const formData = ref({})
const defaultValue = ref({})
const isEditing = ref(false)

const getDnsConfiguration = () => {
  getDnsConfigurationApi().then((data) => {
    defaultValue.value = { ...data }
    formData.value = { ...data }
  })
}

const cancelEditing = () => {
  isEditing.value = false
  formData.value = {
    ...defaultValue.value,
  }
}

const handleSubmit = () => {
  processing.value = true
  updateDnsConfigurationApi(formData.value)
    .then((response) => {
      isEditing.value = false
      defaultValue.value = response
      formData.value = response
    })
    .finally(() => {
      processing.value = false
    })
}

onMounted(() => {
  getDnsConfiguration()
})
</script>
