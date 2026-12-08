import BaseModule from '../baseModules'
import Routes from './support-portal-routes.js'
import configs from './config'

class SupportPortalModule extends BaseModule {
  /**
   * @constructor
   * @param {[key: string]: string} config
   */
  constructor(config = configs) {
    /** string name this name is used to get module from module manager */
    super(config.name, config)
    this.translationKey = config.translationKey || config.name
    this.routes = Routes
  }
}

export default SupportPortalModule
