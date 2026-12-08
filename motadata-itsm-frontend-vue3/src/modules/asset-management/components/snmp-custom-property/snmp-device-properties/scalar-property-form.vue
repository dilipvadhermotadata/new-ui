<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow v-if="formData.tableName" :gutter="0">
        <MCol :size="6" class="pb-2">
          <h5>{{ tc('table') }}: {{ formData.tableName }}</h5>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="6" class="px-2">
          <FlotoFormItem
            id="oid-lablel-input"
            v-model="formData.oidLablel"
            :placeholder="__tc('display_name')"
            rules="required|short_text"
            :label="__tc('display_name')"
          />
        </MCol>
        <MCol :size="6" class="px-2">
          <FlotoFormItem
            id="oid-input"
            v-model="formData.oid"
            :placeholder="__tc('oid')"
            rules="required|system_oid"
            :label="__tc('oid')"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ScalarPropertyForm' })

const { tc, __tc } = useI18n()

defineProps({
  formData: { type: Object, required: true },
})
</script>
