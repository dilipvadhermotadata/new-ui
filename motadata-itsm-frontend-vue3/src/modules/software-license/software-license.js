import BaseModule from '../baseModules'
import Routes from './software-license-routes.js'
import configs from './config'

class SoftwareLicenseModule extends BaseModule {
  /**
   * @constructor
   * @param {{ [key: string]: string }} config
   */
  constructor(config = configs) {
    // string name this name is used to get module from module manager
    super(config.name, config)
    this.routes = Routes
  }
}

export default SoftwareLicenseModule
