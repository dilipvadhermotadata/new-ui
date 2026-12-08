import BaseModule from '../baseModules'
import routes from './organization-routes'
import config from './config'

class OrganizationModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default OrganizationModule
