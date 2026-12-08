import BaseModule from '../baseModules'
import routes from './business-hours-routes'
import config from './config'

class BusinessHoursModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default BusinessHoursModule
