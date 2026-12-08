import { defineStore } from 'pinia'
import { isLoggedIn } from '@utils/auth'
import { getTaskTypes } from './api'

export const useTaskStore = defineStore('task', {
  state: () => ({
    taskType: [],
  }),
  getters: {
    defaultTaskType: (state) => (state.taskType.length ? state.taskType[0].id : undefined),
    taskTypeOptions: (state) => {
      const types = state.taskType
      return types.map((t) => ({ ...t, key: t.id, text: t.name }))
    },
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(params) {
      const data = await getTaskTypes(params)
      this.taskType = Object.freeze(data)
      return data
    },
    destroy() {
      this.taskType = []
    },
  },
})
