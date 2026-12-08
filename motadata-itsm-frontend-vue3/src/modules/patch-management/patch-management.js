import BaseModule from '../baseModules'
import routes from './patch-management-routes'
import config from './config'

class PatchManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default PatchManagementModule
