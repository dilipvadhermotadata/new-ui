<template>
  <MRow :class="{ 'px-4': !grouped }">
    <MCol :size="6">
      <FlotoFormItem
        id="name-input"
        v-model="value.name"
        auto-focus
        :label="t('name')"
        rules="required"
        :placeholder="t('name')"
        :disabled="disabled"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="module-picker"
        v-model="value.moduleName"
        :label="t('module')"
        rules="required"
      >
        <FlotoModuleSelector
          v-model="value.moduleName"
          as-dropdown
          :disabled="Boolean(value.id) || disabled"
          :available-modules="dashboardContext.availableModules"
          confirm
        />
      </FlotoFormItem>
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="description-input"
        v-model="value.description"
        :disabled="disabled"
        :label="t('description')"
        :placeholder="t('description')"
        type="textarea"
        :rows="5"
      />
    </MCol>
    <MCol :size="12">
      <WidgetAccessLevel
        :value="value"
        :reset-form="resetForm"
        :disabled="disabled"
        :cxo-users="cxoUsers"
      />
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="query-input"
        v-model="value.customQuery"
        :label="t('query')"
        rules="required"
      >
        <div class="custom-query-content">
          <CodeEditor
            v-model="value.customQuery"
            :disabled="disabled"
            :options="{
              mode: 'text/x-mysql',
              placeholder: t('query'),
            }"
          />
        </div>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, inject, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CodeEditor from '@/components/code-editor.vue'
import WidgetAccessLevel from './widget-access-level.vue'
import { getUsersApi } from '@/modules/users/users-api'
import { transformTechnicianPickerOptions } from '@/data/user'

const props = defineProps({
  value: { type: Object, required: true },
  resetForm: { type: Function, default: () => {} },
  disabled: { type: Boolean, default: false },
  grouped: { type: Boolean, default: false },
})

const emit = defineEmits(['cxoUsers'])

const { t } = useI18n()
const dashboardContext = inject('dashboardContext')

const cxoUsers = ref([])

const getUsers = () => {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    const users = (data.items || []).map(transformTechnicianPickerOptions)
    cxoUsers.value = users
    emit('cxoUsers', users)
  })
}

onMounted(() => {
  getUsers()
})
</script>

<style lang="less">
.custom-query-content {
  :deep(.cm-editor) {
    height: 20vh;
  }
}
</style>
