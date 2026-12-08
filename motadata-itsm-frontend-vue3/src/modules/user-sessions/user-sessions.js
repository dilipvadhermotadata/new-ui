import BaseModule from '../baseModules'
import Routes from './user-sessions-routes.js'
import configs from './config'

class UserSessionsModule extends BaseModule {
  /**
   * @constructor
   * @param {[key: string]: string} config
   */
  constructor(config = configs) {
    /** string name this name is used to get module from module manager */
    super(config.name, config)
    this.translationKey = config.translationKey || config.name
  }
  routes = Routes
}

export default UserSessionsModule
