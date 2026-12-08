import BaseModule from '../baseModules'
import routes from './category-routes'
import config from './config'

class CategoryModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default CategoryModule
