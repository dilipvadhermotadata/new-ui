import BaseModule from '../baseModules'
import routes from './release-management-routes'
import config from './config'

class ReleaseManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ReleaseManagementModule
