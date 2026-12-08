<template>
  <div :id="status.name" class="flex flex-1 items-center min-w-0 text-ellipsis">
    <InlineEdit
      :model-value="status.name"
      :item-style="{ display: 'flex', flex: 1, alignItems: 'center' }"
      class="min-w-0"
      @update:model-value="$emit('update', { ...status, name: $event })"
      @current-editing="$emit('current-editing', $event)"
    >
      <template #item-renderer="{ edit }">
        <ColorPicker
          id="color-picker"
          :model-value="status.color"
          @update:modelValue="$emit('update', { ...status, color: $event })"
        />
        <MTooltip placement="topLeft">
          <template #trigger>
            <div class="item-title flex-1 mx-1 text-ellipsis">
              {{ status.name }}
            </div>
          </template>
          {{ status.name }}
        </MTooltip>
        <HoverableAction v-if="!disabled">
          <template #default="{ stickAction, unstickAction }">
            <div class="flex items-center">
              <StatusForm
                v-if="moduleName === Constants.REQUEST && status.canEdit"
                :default-value="status"
                :module-name="moduleName"
                @submit="$emit('update', $event)"
              >
                <MTooltip>
                  <template #trigger>
                    <MButton v-if="status.canEdit" variant="transparent" class="small-icon-button">
                      <MIcon id="edit-icon" name="pencil" size="lg" />
                    </MButton>
                  </template>
                  {{ t('edit') }}
                </MTooltip>
              </StatusForm>
              <MTooltip v-if="moduleName !== Constants.REQUEST && status.canEdit">
                <template #trigger>
                  <MButton
                    v-if="status.canEdit"
                    variant="transparent"
                    tabindex="0"
                    class="small-icon-button"
                    :aria-label="t('edit')"
                    @keydown.space.enter.stop="edit"
                    @click="edit"
                  >
                    <MIcon id="edit-icon" name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>

              <FlotoDeleteBtn
                v-if="status.canDelete && !status.default"
                id="delete-icon"
                size="lg"
                only-icon
                :message="
                  t('confirm_remove_item', {
                    item: `${tc('status')}`,
                  })
                "
                @trigger="stickAction"
                @cancel="unstickAction"
                @confirm="$emit('remove', status)"
              />
            </div>
          </template>
        </HoverableAction>
      </template>
    </InlineEdit>
    <MTooltip v-if="useSla">
      <template #trigger>
        <a href="javascript:;" class="text-neutral-light">
          <MSwitch
            id="run-sla"
            :disabled="
              status.systemName === 'Open' ||
              status.systemName === 'Closed' ||
              status.systemName === 'Resolved'
            "
            size="small"
            class="!mx-2"
            :checked="status.runSla"
            @change="$emit('update', { ...status, runSla: $event })"
          />
        </a>
      </template>
      {{ t('run_sla') }}
    </MTooltip>
    <MTooltip v-if="useSla">
      <template #trigger>
        <a href="javascript:;" class="text-neutral-light">
          <MSwitch
            id="run-uc"
            :disabled="
              status.systemName === 'Open' ||
              status.systemName === 'Closed' ||
              status.systemName === 'Resolved'
            "
            size="small"
            class="!mr-2"
            :checked="status.runUc"
            @change="$emit('update', { ...status, runUc: $event })"
          />
        </a>
      </template>
      {{ t('run_uc') }}
    </MTooltip>
    <MTooltip v-if="!hideDefaultAction">
      <template #trigger>
        <a href="javascript:;" class="text-neutral-light">
          <MSwitch
            id="default"
            :disabled="status.default"
            size="small"
            :checked="status.default"
            @change="$emit('update', { ...status, default: $event })"
          />
        </a>
      </template>
      {{ t('set_as_default') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import HoverableAction from '@/components/hoverable-action.vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import ColorPicker from '@/components/color-picker.vue'
import StatusForm from './status-form.vue'

defineOptions({
  name: 'StatusItem',
})

defineProps({
  status: { type: Object, required: true },
  useSla: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  hideDefaultAction: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  requestStatusEditFn: { type: Function, default: undefined },
})

defineEmits(['update', 'remove', 'current-editing'])

const { t, tc } = useI18n()
</script>
