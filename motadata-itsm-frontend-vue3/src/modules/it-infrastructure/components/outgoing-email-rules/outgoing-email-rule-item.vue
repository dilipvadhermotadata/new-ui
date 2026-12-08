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
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="outgoing-mail-picker"
            :label="tc('outgoing_email')"
            :placeholder="tc('outgoing_email')"
            rules="required|nonzero"
            :model-value="item.targetMailSendConfigId"
          >
            <OutgoingMailPicker v-model="item.targetMailSendConfigId" as-input />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem :label="tc('condition', 2)">
            <QualificationList
              ref="qualificationList"
              v-model="item.qualifications"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              :operators="(item.qualifications || []).operators"
              :qualification-options="qualificationOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@components/qualification/qualification-list.vue'
import OutgoingMailPicker from '@components/data-picker/outgoing-mail-picker.vue'

defineOptions({ name: 'OutgoingEmailRuleItem' })

const props = defineProps({
  qualificationOptions: {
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
</script>
