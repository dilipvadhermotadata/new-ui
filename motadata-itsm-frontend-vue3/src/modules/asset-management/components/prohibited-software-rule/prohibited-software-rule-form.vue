<template>
  <MRow class="px-2" :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <NumberedSection :title="t('basic_information')">
        <MRow :gutter="0">
          <MCol class="pr-2">
            <FlotoFormItem
              id="name-input"
              v-model="formData.name"
              :disabled="disabled"
              :placeholder="t('name')"
              rules="required|short_text"
              :label="t('name')"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol class="pr-2" :size="12">
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              :disabled="disabled"
              :placeholder="t('description')"
              :label="t('description')"
              rules="description"
              auto-focus
              type="textarea"
            />
          </MCol>
        </MRow>
      </NumberedSection>

      <NumberedSection :title="tc('condition', 2)">
        <QualificationList
          ref="qualificationListRef"
          v-model="formData.qualifications"
          :module-name="formData.moduleName"
          :operators="formData.qualifications.operators"
          :qualification-options="qualificationOptions"
        />
      </NumberedSection>

      <NumberedSection :title="t('actions')">
        <PlatformUninstallAction :form-data="formData" variant="rule" :disabled="disabled" />
      </NumberedSection>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@/components/qualification/qualification-list.vue'
import PlatformUninstallAction from '@/modules/asset-management/components/shared/platform-uninstall-action.vue'
import NumberedSection from '@/modules/asset-management/components/shared/numbered-section.vue'
import { defaultPlatformActionMap } from '@/modules/asset-management/helpers/os-uninstall-config'

defineOptions({ name: 'ProhibitedSoftwareRuleForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  supportData: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

if (!props.formData.platformActionMap) {
  props.formData.platformActionMap = defaultPlatformActionMap()
}

const qualificationOptions = computed(() => {
  return props.supportData.qualifications || []
})
</script>
