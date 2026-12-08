<template>
  <MCol class="relative">
    <div class="absolute top-2 inline-flex items-center z-10" :class="isRtl ? 'left-2' : 'right-2'">
      <MTooltip>
        <template v-slot:trigger>
          <MButton
            id="item-drag-btn"
            class="drag-handle small-icon-button cursor-move mx-1"
            variant="transparent"
            :shadow="false"
            :aria-label="tc('drag')"
          >
            <MIcon name="arrows" size="lg" />
          </MButton>
        </template>
        {{ tc('drag') }}
      </MTooltip>
      <MTooltip>
        <template v-slot:trigger>
          <MButton
            id="item-delete-btn"
            class="small-icon-button mx-1"
            variant="transparent"
            :shadow="false"
            :aria-label="tc('delete')"
            @click.prevent="remove"
          >
            <MIcon name="trash-alt" size="lg" class="text-secondary-red" />
          </MButton>
        </template>
        {{ tc('delete') }}
      </MTooltip>
    </div>
    <MRow :gutter="0">
      <MCol class="mx-2">
        <FlotoFormItem
          id="deploy-action-type"
          :vid="`${item.guid}-deployAction`"
          :label="t('action_type')"
        >
          <MRadioGroup
            v-model="item.deployAction"
            as-button
            :options="deployActionOptionsLocal()"
            :disabled="disabled"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow :gutter="0">
      <MCol :size="12" class="mx-1 p-1 relative">
        <FlotoFormItem
          id="command-arguments-input"
          v-model="item.commandWithArguments"
          auto-focus
          :vid="`${item.guid}-commandInstall`"
          rules="subject"
          :label="t('command_argument')"
          :placeholder="t('command_argument')"
        />
        <div
          class="text-secondary-red font-thin md-text-xs"
          :style="
            isRtl
              ? { position: 'absolute', left: '0', top: '0' }
              : { position: 'absolute', right: '0', top: '0' }
          "
        >
          {{ commandNote }}
        </div>
      </MCol>
    </MRow>
    <MRow :size="12" :gutter="0">
      <MCol :size="3" class="p-2">
        <FlotoFormItem
          id="exit-code"
          v-model="item.exitCode"
          type="number"
          :precision="0"
          :vid="`${item.guid}-exitCode`"
          :label="t('exit_code')"
          :placeholder="t('exit_code')"
        />
      </MCol>
      <MCol :size="9" class="p-2">
        <FlotoFormItem
          id="file-input"
          v-model="item.files"
          :label="t('upload_file')"
          :vid="`${item.guid}-value`"
          rules="required"
        >
          <FlotoAttachment
            v-model="item.files"
            :max-files="1"
            upload-api="/api/upload/bigdeliverable"
            ignore-preference-validation
            :allowed-extensions="['vbs', 'ps1', 'bat']"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol class="m-2">
        <FlotoFormItem
          id="proceed-installation"
          :vid="`${item.guid}-proceedInstallation`"
          :label="
            actionType === 'pre_installation'
              ? tc('proceed_installation_if_configuration_fails')
              : tc('proceed_next_task_if_configuration_fails')
          "
        >
          <MSwitch
            :checked="item.procceedInstallation"
            size="small"
            @change="item.procceedInstallation = $event"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </MCol>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { generateId } from '@/utils/id'
import { deployActionOptions } from '../../helpers/option-map'

defineOptions({ name: 'PrePostInstallationItemRow' })

defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  remove: { type: Function, default: undefined },
  actionType: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const deployActionOptionsLocal = deployActionOptions
const commandNote = tc('command_note')
const guid = generateId()
</script>
