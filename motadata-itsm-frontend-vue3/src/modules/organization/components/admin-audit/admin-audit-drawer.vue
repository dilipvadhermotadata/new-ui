<template>
  <FlotoAnchorLink :aria-label="`${tc('history')}`" @click="triggerAction">
    <slot name="trigger">
      <MTooltip>
        <template #trigger>
          <MIcon name="history" class="mx-1" />
        </template>
        {{ tc('history') }}
      </MTooltip>
    </slot>
    <FlotoDrawer width="55%" :open="showDrawer" @hide="showDrawer = false">
      <template #title>
        <slot name="title">
          {{ tc('history', 2) }}
        </slot>
      </template>
      <FlotoForm
        ref="formRef"
        :show-notification="false"
        :validate-on-mount="false"
        @submit="filterChanged"
      >
        <template #submit><span /></template>
        <MRow class="flex items-center" :gutter="0">
          <MCol :size="3" class="flex items-center">
            <FlotoFormItem
              v-model="dataFilter.startDate"
              name="startDate"
              :label="`${t('from')}`"
              :rules="{
                required: true,
                max_date: dataFilter.endDate,
              }"
            >
              <FlotoDatePicker
                v-model="dataFilter.startDate"
                :allow-clear="false"
                :max-date="dataFilter.endDate"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="3" class="flex items-center">
            <FlotoFormItem
              v-model="dataFilter.endDate"
              name="endDate"
              :label="`${t('to')}`"
              :rules="{
                required: true,
                min_date: dataFilter.startDate,
              }"
            >
              <FlotoDatePicker
                v-model="dataFilter.endDate"
                :allow-clear="false"
                :min-date="dataFilter.startDate"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="3" class="flex items-end !mt-4">
            <MButton type="submit" @click="handleSubmit">
              {{ tc('search') }}
            </MButton>
          </MCol>
        </MRow>
      </FlotoForm>
      <AdminAuditList
        ref="listRef"
        :module-name="moduleName"
        :resource-id="resourceId"
        :fetch-fn="getAdminAuditItems"
        v-bind="$attrs"
      />
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment'
import Constants from '@constants'
import AdminAuditList from './admin-audit-list.vue'
import { getAdminAuditApi } from '../../admin-audit-api'

defineOptions({
  name: 'AdminAuditDrawer',
  inheritAttrs: false,
})

const props = defineProps({
  useIcon: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  fetchFn: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger'])

// Composables
const { t, tc } = useI18n()

// Template refs
const formRef = ref(null)
const listRef = ref(null)

// Reactive data
const showDrawer = ref(false)
const dataFilter = reactive({
  ...(props.moduleName !== Constants.DASHBOARD ? { refModel: [props.moduleName] } : {}),
  refId: props.resourceId,
  startDate: moment().subtract(5, 'days').startOf('day').unix() * 1000,
  endDate: moment().endOf('day').unix() * 1000,
})

// Methods
const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

const getAdminAuditItems = (limit, offset) => {
  if (props.fetchFn) {
    return props.fetchFn(dataFilter, limit, offset)
  }
  return getAdminAuditApi(dataFilter, limit, offset)
}

const handleSubmit = () => {
  formRef.value?.submit()
}

const filterChanged = (data) => {
  Object.assign(dataFilter, {
    ...data,
    ...(props.moduleName !== Constants.DASHBOARD ? { refModel: [props.moduleName] } : {}),
    refId: props.resourceId,
  })

  setTimeout(() => {
    refresh()
  })
}

const refresh = () => {
  listRef.value?.refresh()
}

// Lets a caller open the drawer directly (e.g. a dropdown menu item, where
// nesting our own trigger anchor inside the menu's click handling is unreliable).
defineExpose({
  open: () => {
    showDrawer.value = true
  },
})
</script>
