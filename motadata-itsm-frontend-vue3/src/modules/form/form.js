import BaseModule from '../baseModules'
import routes from './form-routes'
import config from './config'

class FormModule extends BaseModule {
  constructor() {
    super('form', config)
    this.routes = routes
  }
}

export default FormModule
