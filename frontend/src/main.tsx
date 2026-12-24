import { startLanguage } from './i18n'
import './index.css'

// The language first, then the app: pages may read their words as soon as they load.
void startLanguage()
  .then(() => import('./start'))
  .then(({ start }) => start(document.getElementById('root')!))
