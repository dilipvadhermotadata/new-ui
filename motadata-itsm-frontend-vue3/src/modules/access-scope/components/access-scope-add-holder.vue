<template>
  <MPopover
    trigger=""
    placement="bottomLeft"
    :overlay-style="{ minWidth: '450px', zIndex: 1000 }"
    :open="isOpen"
    @openChange="isOpen = $event"
  >
    <template #trigger>
      <div
        v-if="disabledReason"
        :aria-label="label"
        aria-disabled="true"
        class="flex items-center mb-2 text-neutral-light cursor-not-allowed"
      >
        <MIcon name="plus-circle" size="lg" class="mr-1 -mt-0.5" />
        {{ label }}
        <small class="ml-2">{{ disabledReason }}</small>
      </div>
      <FlotoAnchorLink
        v-else
        :aria-label="label"
        class="flex items-center mb-2"
        @click="isOpen = !isOpen"
      >
        <!-- No left margin, so the icon starts at the list's edge; -mt-0.5 lifts the circle 1px
             onto the text's cap line, where centring the boxes leaves it hanging low. -->
        <MIcon name="plus-circle" size="lg" class="mr-1 -mt-0.5" />
        {{ label }}
      </FlotoAnchorLink>
    </template>
    <template #content>
      <MRow>
        <MCol>
          <h6 class="text-primary">{{ label }}</h6>
        </MCol>
      </MRow>
      <FlotoForm layout="vertical" @submit="handleSubmit">
        <FlotoFormItem :id="`${group ? 'group' : 'technician'}-holder-picker`" :label="label">
          <FlotoTechnicianGroupPicker v-if="group" v-model="selected" multiple />
          <!-- No `hide-tenant`: the tenant/super-admin technician holds scopes like anyone
               else, and filtering them out can leave the list empty. -->
          <FlotoTechnicianPicker v-else v-model="selected" :exclude-ids="excludeIds" multiple />
        </FlotoFormItem>
        <template #submit>
          <MButton
            :id="`${group ? 'group' : 'technician'}-add-btn`"
            type="submit"
            variant="primary"
          >
            {{ t('add') }}
          </MButton>
          <MButton
            :id="`${group ? 'group' : 'technician'}-cancel-btn`"
            variant="default"
            class="mx-1"
            @click="hide"
          >
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianMethods } from '@/state/technician/helpers'

defineOptions({ name: 'AccessScopeAddHolder' })

const props = defineProps({
  label: { type: String, required: true },
  // The group picker reads from the store and takes no exclusion list, so already added groups
  // stay selectable; the assign form dedupes them.
  group: { type: Boolean, default: false },
  excludeIds: { type: Array, default: () => [] },
  // Set when nothing can be added, e.g. on a disabled scope: the link is greyed out and says why.
  disabledReason: { type: String, default: '' },
})

const emit = defineEmits(['submit'])

const { t } = useI18n()
const { initTechnicians } = useTechnicianMethods()

const selected = ref([])
const isOpen = ref(false)

// The technician picker lists from the technician store, which is loaded lazily by whichever
// screen needs it first. Without this the picker can come up empty on a cold load straight
// into this tab. `init` no-ops once the directory is in memory.
onMounted(() => {
  if (!props.group) initTechnicians()
})

function hide() {
  isOpen.value = false
  selected.value = []
}

function handleSubmit() {
  emit('submit', selected.value)
  hide()
}
</script>
