import { ref, onMounted, onUnmounted } from 'vue'

export function useDateTime() {
  const currentDate = ref('')
  const currentTime = ref('')
  let timeInterval = null

  const updateDateTime = () => {
    const now = new Date()
    const month = now.getMonth() + 1
    const day = now.getDate()
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[now.getDay()]
    
    currentDate.value = `${month}月${day}日 ${weekday}`
    currentTime.value = now.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  onMounted(() => {
    updateDateTime()
    timeInterval = setInterval(updateDateTime, 1000)
  })

  onUnmounted(() => {
    if (timeInterval) {
      clearInterval(timeInterval)
    }
  })

  return {
    currentDate,
    currentTime
  }
}
