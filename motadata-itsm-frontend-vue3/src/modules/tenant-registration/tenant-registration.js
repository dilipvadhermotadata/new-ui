import BaseModule from '../baseModules'
import Routes from './tenant-registration-routes.js'
import configs from './config'

class TenantRegistrationModule extends BaseModule {
  /**
   * @constructor
   * @param {[key: string]: string} config
   */
  constructor(config = configs) {
    super(config.name, config)
    this.translationKey = config.translationKey || config.name
  }

  getRoutes() {
    return Routes
  }
}

export default TenantRegistrationModule
