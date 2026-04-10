import '@tabler/icons-webfont/dist/tabler-icons.min.css'
import 'vuetify/styles'
import { mount } from './entry'

const container = document.querySelector<HTMLElement>('[data-remote]')
if (container) {
  void mount(container, { remoteBase: '/', remoteSubpath: '/' })
}
