import BaseModule from '../baseModules'
import routes from './change-management-routes'
import config from './config'

class ChangeManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ChangeManagementModule
