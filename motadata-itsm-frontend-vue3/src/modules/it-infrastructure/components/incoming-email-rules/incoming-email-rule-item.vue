<template>
  <MRow :gutter="0">
    <MCol :size="12" class="!flex justify-end">
      <MButton
        id="item-drag-btn"
        class="drag-handle mr-1 cursor-move"
        variant="transparent"
        :shadow="false"
      >
        <MIcon name="arrows" />
      </MButton>
      <FlotoAnchorLink :aria-label="tc('delete')" class="mt-1" @click.prevent="remove">
        <MTooltip>
          <template v-slot:trigger>
            <MIcon id="item-delete-btn" name="trash-alt" class="text-secondary-red" />
          </template>
          {{ tc('delete') }}
        </MTooltip>
      </FlotoAnchorLink>
    </MCol>
    <MCol>
      <MRow :gutter="0">
        <MCol :size="12">
          <FlotoFormItem id="disabled" :label="tc('enabled')">
            <MSwitch :checked="item.enabled" size="small" @change="item.enabled = $event" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem :label="tc('condition', 2)">
            <QualificationList
              ref="qualificationListRef"
              v-model="item.qualifications"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              :operators="(item.qualifications || []).operators"
              :qualification-options="qualificationOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="action-input"
            :label="tc('action')"
            :model-value="item.actions"
            rules="required"
          >
            <ActionList
              v-model="item.actions"
              :module-name="moduleName"
              :action-options="actionOptions"
              :use-description="false"
              :show-labels="false"
              :use-email-content="true"
              :use-sms-content="true"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@components/qualification/qualification-list.vue'
import ActionList from '@components/action/action-list.vue'

defineOptions({ name: 'IncomingEmailRuleItem' })

const props = defineProps({
  qualificationOptions: {
    type: Array,
    default() {
      return []
    },
  },
  actionOptions: {
    type: Array,
    default() {
      return []
    },
  },
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  remove: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  moduleName: {
    type: String,
    default: undefined,
  },
  subModuleName: {
    type: String,
    default: undefined,
  },
})

const { tc } = useI18n()

const qualificationListRef = ref(null)
</script>
