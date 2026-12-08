import { defineStore } from 'pinia'
import { getLeaveTypeApi } from './api'

export const useLeaveTypeStore = defineStore('leaveType', {
  state: () => ({
    leaveTypes: [],
    isLeaveTypeLoaded: false,
  }),
  getters: {
    leaveTypeOptions: (state) => state.leaveTypes,
  },
  actions: {
    async fetch() {
      const data = await getLeaveTypeApi(true)
      this.leaveTypes = Object.freeze(data)
      this.isLeaveTypeLoaded = true
    },
    destroy() {
      this.leaveTypes = []
      this.isLeaveTypeLoaded = false
    },
  },
})
