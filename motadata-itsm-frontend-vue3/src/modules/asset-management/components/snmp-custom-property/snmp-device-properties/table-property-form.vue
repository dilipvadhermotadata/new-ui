<template>
  <div class="flex flex-col">
    <a class="m-align-button !mx-4" @click="handleTrigger">
      <slot>
        <MButton> {{ t('add_table_property') }} </MButton>
      </slot>
      <FlotoDrawerForm
        :open="isDrawerOpen"
        width="55%"
        @cancel="cancelAction"
        @submit="handleCreate"
      >
        <template v-slot:header>
          {{ t('add_table_property') }}
        </template>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="table-name-input"
              :placeholder="__tc('table_name')"
              :model-value="formData.tableName"
              rules="required|short_text"
              :label="__tc('table_name')"
            >
              <TableNamePicker v-model="formData.tableName" :parent-id="deviceId" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow
          class="border-b border-t-0 border-l-0 border-r-0 border-solid border-neutral-lighter p-1"
        >
          <MCol :size="4">
            <b>{{ __tc('display_name') }}</b>
          </MCol>
          <MCol :size="4">
            <b>{{ __tc('oid') }}</b>
          </MCol>
          <MCol :size="4">
            <b>{{ tc('action') }}</b>
          </MCol>
        </MRow>
        <FlotoFormItem
          :validation-label="__tc('table_property')"
          :model-value="formData.properties"
          rules="required"
        >
          <MultipleFormItem v-model="formData.properties" :add-btn-text="t('add_table_property')">
            <template v-slot="{ item, remove, add, isLastItem, isFirstItem, update }">
              <PropertyRow
                type="table_property"
                :item="item"
                :update="update"
                :remove="remove"
                :add="add"
              />
            </template>
          </MultipleFormItem>
        </FlotoFormItem>
        <template v-slot:actions="{ submit, hide }">
          <MButton id="add-btn" :loading="processing" @click="submit">
            {{ t('add') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoDrawerForm>
    </a>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItem from '@/components/multiple-form-item.vue'
import { bulkCreateSnmpPropertyApi } from '../../../api/snmp-properties-api'
import PropertyRow from './property-row.vue'
import TableNamePicker from './table-name-picker.vue'

defineOptions({ name: 'TablePropertyForm' })

const { t, tc, __tc } = useI18n()
const emit = defineEmits(['refresh', 'trigger'])

const props = defineProps({
  deviceId: { type: Number, required: true },
})

const isDrawerOpen = ref(false)
const processing = ref(false)
const formData = reactive({
  properties: [],
})

function cancelAction() {
  isDrawerOpen.value = false
}

function handleCreate() {
  const requestData = formData.properties.map((p) => ({
    ...p,
    tableName: formData.tableName,
    fieldType: 'tabular',
  }))
  bulkCreateSnmpPropertyApi(props.deviceId, requestData).then(() => {
    isDrawerOpen.value = false
    emit('refresh')
    formData.properties = []
    formData.tableName = undefined
  })
}

function handleTrigger() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}
</script>
