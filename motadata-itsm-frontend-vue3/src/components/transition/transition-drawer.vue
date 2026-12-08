<template>
  <FlotoDrawer
    width="60%"
    :open="show"
    @update:open="(val) => emit('update:show', val)"
    @hide="emit('update:show', false)"
  >
    <template #title>
      <span class="text-neutral">
        {{ `${t('type_transition_name', { type: tc(type), name: resourceName || resource.name })}` }}
      </span>
    </template>
    <!-- flex-none keeps the sections at natural height: the drawer body would otherwise
         shrink them and every table would grow its own scrollbar -->
    <div class="flex flex-col flex-none">
      <template v-if="type === 'status'">
        <template v-if="showStageTransition">
          <TransitionDetails
            transition-type="stage_changed"
            :module-name="moduleName"
            :resource-id="resource.id"
            :field-name="`${tc('stage')}`"
          />
          <MDivider />
        </template>
        <TransitionDetails
          transition-type="status_changed"
          :module-name="moduleName"
          :resource-id="resource.id"
          :field-name="`${tc('status')}`"
        />
      </template>
      <template v-else-if="type === 'assignment'">
        <TransitionDetails
          transition-type="technician_changed"
          :module-name="moduleName"
          :resource-id="resource.id"
          :field-name="`${tc('technician')}`"
        />
        <MDivider />
        <TransitionDetails
          transition-type="technician_group_changed"
          :module-name="moduleName"
          :resource-id="resource.id"
          :field-name="`${t('technician_group')}`"
        />
      </template>
    </div>
    <template #actions="{ hide }">
      <MButton id="done-btn" variant="default" @click="hide">
        {{ tc('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import TransitionDetails from './transition-details.vue'
import constants from '@/constants'
import { computed } from 'vue'

defineOptions({ name: 'TransitionDrawer' })

const props = defineProps({
  moduleName: { type: String, required: true },
  type: { type: String, required: true },
  resource: { type: Object, required: true },
  // CMDB items carry ciName instead of name
  resourceName: { type: String, default: undefined },
  show: { type: Boolean, required: true },
})

const { t, tc } = useI18n()

// Gated on module, not on data: an empty Stage block on a Problem is a visible defect
const showStageTransition = computed(
  () => props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE
)

const emit = defineEmits(['update:show'])
</script>
