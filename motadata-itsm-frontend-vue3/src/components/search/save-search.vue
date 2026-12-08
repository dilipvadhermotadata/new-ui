<template>
  <MTooltip placement="top">
    <template v-slot:trigger>
      <MPopover
        ref="popover"
        transition-name="slide-up"
        overlay-class-name="picker-overlay"
        placement="bottomLeft"
        :open="isOpen"
        @openChange="handleOpenChange"
        trigger="click"
      >
        <template v-slot:trigger>
          <button
            type="button"
            :aria-label="`${t(searchLabel ? 'update_search' : 'save_search')}`"
            :aria-expanded="isOpen"
            :aria-haspopup="true"
            :class="isSaved ? 'text-primary' : 'text-neutral-light'"
            @click="handleShow"
            @keydown.enter="handleShow"
            @keydown.space.prevent="handleShow"
          >
            <MIcon
              name="star"
              :type="isSaved ? 'fas' : 'fal'"
              size="lg"
              style="vertical-align: unset"
            />
          </button>
        </template>
        <template v-slot:content>
          <div
            class="flex-1 overflow-hidden"
            role="dialog"
            :aria-label="`${t('save_search')}`"
            aria-modal="true"
          >
            <MCol class="p-4">
              <FlotoForm
                ref="form"
                class="min-h-0 flex flex-col"
                layout="vertical"
                @submit="handleSubmit"
              >
                <FlotoFormItem
                  v-model="data.name"
                  auto-focus
                  :placeholder="t('name')"
                  :label="`${t('save_search')}`"
                  :validation-label="t('name')"
                  rules="required"
                />
                <FlotoFormItem :label="t('visibility')">
                  <MRadioGroup v-model="data.scope" size="small" :options="visibilityOptions" />
                </FlotoFormItem>
                <FlotoFormItem
                  v-if="data.scope === 'technician_in_group'"
                  :label="t('group')"
                  rules="required"
                  v-model="data.group"
                >
                  <FlotoTechnicianGroupPicker
                    v-model="data.group"
                    as-input
                    :placeholder="`${t('select_group')}`"
                  />
                </FlotoFormItem>
                <template v-slot:submit>
                  <div class="py-2">
                    <MCol class="text-right">
                      <MButton
                        :disabled="!data.name"
                        outline
                        size="small"
                        type="button"
                        class="!mr-2"
                        @click="handleSaveAs"
                      >
                        {{ t('save_as') }}
                      </MButton>
                      <MButton
                        v-if="search.canUpdate"
                        :disabled="!data.name"
                        outline
                        size="small"
                        class="!mr-2"
                        type="submit"
                      >
                        {{ t(search ? 'update' : 'save') }}
                      </MButton>
                      <MButton outline size="small" @click="cancel" @keydown.escape="cancel">
                        {{ t('cancel') }}
                      </MButton>
                    </MCol>
                  </div>
                </template>
              </FlotoForm>
            </MCol>
          </div>
        </template>
      </MPopover>
    </template>
    {{ t(searchLabel ? 'update_search' : 'save_search') }}
  </MTooltip>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'SaveSearch',
})

// Props
const props = defineProps({
  search: { type: Object, default: undefined },
  searchLabel: { type: String, default: undefined },
  isSaved: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['save', 'save-as'])

// Composables
const { t } = useI18n()

// Template refs
const popover = ref(null)
const form = ref(null)

// Reactive state
const isOpen = ref(false)
const useSaveAs = ref(false)

const data = reactive({
  name: (props.search || {}).canUpdate ? (props.search || {}).name : '',
  scope: (props.search || {}).scope || 'my_self',
  group: (props.search || {}).group,
})

// Computed
const visibilityOptions = computed(() => [
  { text: t('my_self'), value: 'my_self' },
  {
    text: `${t('all_technician')}`,
    value: 'all_technician',
  },
  {
    text: `${t('technician_in_group')}`,
    value: 'technician_in_group',
  },
])

// Methods
const handleGlobalKeydown = (event) => {
  if (event.key === 'Escape' && isOpen.value) {
    cancel()
  }
}

const handleShow = () => {
  isOpen.value = true
  data.name = props.search.canUpdate ? props.search.name : ''
  data.scope = props.search.scope || 'my_self'
  data.group = props.search.group
}

const handleOpenChange = (open) => {
  isOpen.value = open
  if (!open) {
    // Reset form data when popover closes
    data.name = props.search.canUpdate ? props.search.name : ''
    data.scope = props.search.scope || 'my_self'
    data.group = props.search.group
  }
}

const handleSaveAs = () => {
  useSaveAs.value = true
  form.value?.submit()
}

const handleSubmit = () => {
  isOpen.value = false
  emit(useSaveAs.value ? 'save-as' : 'save', { ...data })
  useSaveAs.value = false
}

const cancel = () => {
  isOpen.value = false
}

// Lifecycle
onMounted(() => {
  document.addEventListener('keydown', handleGlobalKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleGlobalKeydown)
})
</script>

<!-- <style lang="less" scoped>
.save-search-trigger {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: var(--neutral-lightest);
  }
  
  &:focus {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
}
</style> -->
