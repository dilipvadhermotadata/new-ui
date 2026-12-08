<template>
  <FlotoAnchorLink
    :aria-label="`${t('predecessors_and_successors')}`"
    class="text-neutral-light hover:text-neutral-light"
    @click="trigger"
  >
    <slot>
      <MTooltip placement="topRight">
        <template v-slot:trigger>
          <MIcon name="tasks" size="lg" class="mr-2" />
        </template>
        {{ t('predecessors_and_successors') }}
      </MTooltip>
    </slot>
    <FlotoDrawer ref="drawer" width="60%" :open="isDrawerOpen" @hide="cancelAction">
      <template v-slot:title>
        {{ t('predecessors_and_successors') }} - {{ task.name }}: {{ task.subject }}
      </template>
      <MRow>
        <MCol class="my-2">
          <MTimeline mode="alternate" class="pl-2">
            <MTimelineItem
              v-for="item in availableTasks"
              :key="item.taskId"
              :color="item.timelineColor"
            >
              <template #dot>
                <MIcon v-if="item.taskId === task.taskId" name="clock" style="font-size: 16px" />
              </template>
              <MDivider>
                <div class="text-neutral-dark">
                  <div>
                    <FlotoDot :bg="task.color" />
                    <FlotoTaskDrawer disabled :default-task="{ ...item, id: item.taskId }">
                      <template v-slot:trigger="{ open }">
                        <FlotoAnchorLink v-if="canDelete" @click="open">
                          {{ item.name }}: {{ item.subject }}
                        </FlotoAnchorLink>
                        <a v-else> {{ item.name }}: {{ item.subject }} </a>
                      </template>
                    </FlotoTaskDrawer>
                    <FlotoDeleteBtn
                      v-if="item.taskId !== task.taskId && canDelete"
                      id="delete-task"
                      :message="t('confirm_delete_item', { item: `${t('item')}` })"
                      class="mx-2"
                      @confirm="handleDeleteItem(item.id, item)"
                    />
                  </div>
                </div>
              </MDivider>
            </MTimelineItem>
          </MTimeline>
        </MCol>
      </MRow>
      <template v-slot:actions="{ hide }">
        <MButton id="done-btn" variant="default" class="ml-2" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { getTasksApi } from './api'

defineOptions({ name: 'DependencyViewDrawer' })

// Props
const props = defineProps({
  task: { type: Object, required: true },
  tasks: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, default: undefined },
  canDelete: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const { t } = useI18n()

// Reactive data
const moduleName = Constants.PROJECT
const isDrawerOpen = ref(false)
const taskList = ref([...props.tasks])
const loading = ref(true)
const drawer = ref(null)

// Computed properties
const allTasks = computed(() => taskList.value)

const predecessors = computed(() => {
  return (allTasks.value || [])
    .filter((t) => props.task.predecessors.indexOf(t.taskId) >= 0)
    .map((i) => ({ ...i, timelineColor: 'green' }))
})

const successors = computed(() => {
  return (allTasks.value || [])
    .filter((t) => props.task.successors.indexOf(t.taskId) >= 0)
    .map((i) => ({ ...i, timelineColor: 'red' }))
})

const availableTasks = computed(() => {
  const tasks = [
    ...predecessors.value,
    { ...props.task, timelineColor: 'blue' },
    ...successors.value,
  ]
  return tasks
})

// Lifecycle
onMounted(() => {
  if (props.resourceId) {
    const ids = [...props.task.predecessors, ...props.task.successors]
    getTasksApi({ moduleName, ids }, props.resourceId, props.task.taskId).then((data) => {
      taskList.value = (data || {}).items || []
      loading.value = false
    })
  } else {
    loading.value = false
  }
})

// Methods
const trigger = () => {
  if (props.disabled) {
    return
  }
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const handleDeleteItem = (id, item) => {
  const preparedTask = {
    ...props.task,
    id: props.task.taskId,
    predecessors: props.task.predecessors.filter((f) => f !== item.taskId),
    successors: props.task.successors.filter((f) => f !== item.taskId),
  }
  cancelAction()
  emit('change', preparedTask)
}
</script>
