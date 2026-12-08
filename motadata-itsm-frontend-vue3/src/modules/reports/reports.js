import BaseModule from '../baseModules'
import routes from './reports-routes'
import configs from './config'

class ReportsModule extends BaseModule {
  constructor(config = configs) {
    /** string name this name is used to get module from module manager */
    super(config.name, config)
    this.routes = routes
  }
}

export default ReportsModule
