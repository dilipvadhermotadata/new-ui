import BaseModule from '../baseModules'
import routes from './change-model-routes'
import config from './config'

class ChangeModelModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ChangeModelModule
