import { defineStore } from 'pinia'
import api from '@api'
import { transformUser } from '@data/user'
import { encodePublicId } from '@utils/public-id-codec'
import { portalDir } from '@utils/portal-path'

const _inFlight = new Map()

const buildKey = (id, params = {}) => `${id}|${JSON.stringify(params)}`

export const useUserCacheStore = defineStore('userCache', {
  state: () => ({
    users: {},
  }),
  getters: {
    cachedUser(state) {
      return (id, params = {}) => state.users[buildKey(id, params)]
    },
  },
  actions: {
    fetchUser(id, params = {}) {
      const key = buildKey(id, params)
      const cached = this.users[key]
      if (cached) return Promise.resolve({ ...cached })
      const inFlight = _inFlight.get(key)
      if (inFlight) return inFlight.then((user) => ({ ...user }))
      const promise = api
        .get(`${portalDir()}user/${encodePublicId(id)}`, { params: { ...params } })
        .then(transformUser)
        .then((user) => {
          this.users[key] = user
          _inFlight.delete(key)
          return { ...user }
        })
        .catch((err) => {
          _inFlight.delete(key)
          throw err
        })
      _inFlight.set(key, promise)
      return promise
    },
    setUser(user) {
      if (!user || user.id == null) return
      const prefix = `${user.id}|`
      Object.keys(this.users).forEach((key) => {
        if (key.startsWith(prefix)) this.users[key] = user
      })
      Array.from(_inFlight.keys()).forEach((key) => {
        if (key.startsWith(prefix)) _inFlight.delete(key)
      })
    },
    removeUser(id) {
      if (id == null) return
      const prefix = `${id}|`
      Object.keys(this.users).forEach((key) => {
        if (key.startsWith(prefix)) delete this.users[key]
      })
      Array.from(_inFlight.keys()).forEach((key) => {
        if (key.startsWith(prefix)) _inFlight.delete(key)
      })
    },
    destroy() {
      this.users = {}
      _inFlight.clear()
    },
  },
})
