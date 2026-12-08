import { storeToRefs } from 'pinia'
import { useTaskStore } from './taskStore'

export const useTaskComputed = () => {
  const store = useTaskStore()
  const { taskTypeOptions, defaultTaskType } = storeToRefs(store)

  return {
    taskTypeOptions,
    defaultTaskType,
  }
}

export const useTaskMethods = () => {
  const store = useTaskStore()

  return {
    fetchTaskType: store.fetch,
    initTaskType: store.init,
    destroyTaskType: store.destroy,
  }
}

export { useTaskStore }
