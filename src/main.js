import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'

const applyTheme = () => {
  const theme = localStorage.getItem('theme') || 'system'
  if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.body.classList.add('dark-mode')
  } else {
    document.body.classList.remove('dark-mode')
  }
}
applyTheme()

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (!localStorage.getItem('theme') || localStorage.getItem('theme') === 'system') {
    applyTheme()
  }
})

const app = createApp(App)
app.use(router)
app.mount('#app')