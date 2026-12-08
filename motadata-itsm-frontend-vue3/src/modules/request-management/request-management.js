import BaseModule from '../baseModules'
import routes from './request-management-routes'
import config from './config'

class RequestManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default RequestManagementModule
