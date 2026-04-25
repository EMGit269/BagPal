<template>
  <div class="page-container">
    <div class="header">
      <button class="back-btn" @click="goBack">
        <span class="icon">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </span>
        返回
      </button>
      <h1 class="page-title">标签管理</h1>
      <div class="header-action"></div>
    </div>

    <main class="content">
      <!-- 添加标签区域 -->
      <section class="add-tag-section">
        <div class="section-card add-card">
          <div class="card-header">
            <h3>新增标签</h3>
            <p class="subtitle">录入新的硬件标签信息</p>
          </div>
          <div class="form-grid">
            <div class="input-group">
              <label>名称</label>
              <input type="text" v-model="newTag.name" placeholder="例如：我的钱包" />
            </div>
            <div class="input-group">
              <label>
                UID
                <button class="text-btn scan-uid-btn" @click="scanForUid" :disabled="isScanning">
                  {{ isScanning ? '扫描中...' : '硬件扫描获取' }}
                </button>
              </label>
              <input type="text" v-model="newTag.uid" placeholder="输入标签序列号" />
            </div>
          </div>
          <button class="primary-btn" @click="addTag" :disabled="!newTag.name || !newTag.uid">
            确认添加
          </button>
        </div>
      </section>

      <!-- 标签列表展示 -->
      <section class="tags-display-section">
        <div class="section-title-row">
          <h3>标签库</h3>
          <span class="tag-count">{{ globalTags.length }} 个已登记</span>
        </div>

        <div v-if="globalTags.length === 0" class="empty-state">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"></path></svg>
          </div>
          <p>暂无已登记的标签</p>
          <span class="empty-hint">请在上方区域添加新的标签</span>
        </div>

        <div v-else class="tags-grid">
          <div v-for="tag in globalTags" :key="tag.uid" class="tag-card">
            <div class="tag-visual" @click="triggerImageUpload(tag.uid)" title="点击上传照片">
              <img v-if="tag.image" :src="tag.image" class="tag-image-preview" />
              <div v-else class="tag-icon">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
              </div>
            </div>
            <div class="tag-details">
              <div class="tag-name" @click="renameTag(tag)" title="点击重命名">{{ tag.name }}</div>
              <div class="tag-uid">UID: {{ formatId(tag.uid) }}</div>
            </div>
            <button class="action-btn-delete" @click="showDeleteConfirm(tag.uid)" title="删除标签">
              删除
            </button>
          </div>
        </div>
      </section>
      <input type="file" ref="fileInput" accept="image/*" style="display: none" @change="onImageSelected" />
    </main>

    <ConfirmDialog
      :visible="confirmDialog.visible"
      :title="confirmDialog.title"
      :message="confirmDialog.message"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
    <RenameDialog
      :visible="renameDialog.visible"
      :title="renameDialog.title"
      :value="renameDialog.value"
      @confirm="confirmRename"
      @cancel="renameDialog.visible = false"
    />
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { saveGlobalTags, loadGlobalTags, loadDeviceTags, saveDeviceTags, readDataFromFile, saveDataToFile } from '../services/fileService'
import { showError, showSuccess, showWarning, showInfo } from '../services/messageService'
import { bluetoothService } from '../services/bluetoothService'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import RenameDialog from '../components/RenameDialog.vue'

export default {
  name: 'TagManagementPage',
  components: { ConfirmDialog, RenameDialog },
  setup() {
    const router = useRouter()
    const globalTags = ref([])
    const newTag = ref({ name: '', uid: '' })
    const confirmDialog = ref({ visible: false, title: '确认删除', message: '确定要删除这个标签吗？这将同时解除所有设备的关联。', deleteUid: null })
    const renameDialog = ref({ visible: false, title: '重命名标签', value: '', tag: null })
    const fileInput = ref(null)
    const currentTagUidForImage = ref(null)
    
    const isScanning = ref(false)

    const handleEsp32Data = (event) => {
      // 只有在点这边的扫描按钮时才处理数据
      if (!isScanning.value) return; 
      
      const data = event.detail
      isScanning.value = false
      
      if (data.status === 'success' && data.items && data.items.length > 0) {
        // 找出一个还没被录入库里的UID
        const newUids = data.items.map(i => i.uid).filter(uid => !globalTags.value.some(t => t.uid === uid));
        if (newUids.length > 0) {
          newTag.value.uid = newUids[0];
          showSuccess(`获取成功: ${newUids[0]}`);
          if (newUids.length > 1) {
             showWarning(`还发现了另外 ${newUids.length - 1} 个未绑定的标签`);
          }
        } else {
           // 如果所有标签都被录入了
           newTag.value.uid = data.items[0].uid;
           showInfo('未发现新标签，已填入扫描到的第一个');
        }
      } else if (data.status === 'success') {
        showError('扫描成功，但未发现任何标签 (空)');
      }
      // error 情况由 bluetoothService 的弹窗处理了，这里静默即可或者额外处理
    }

    onMounted(async () => {
      const loadedTags = await loadGlobalTags()
      if (loadedTags) globalTags.value = loadedTags
      window.addEventListener('esp32-data', handleEsp32Data)
    })

    onUnmounted(() => {
      window.removeEventListener('esp32-data', handleEsp32Data)
    })
    
    const scanForUid = async () => {
      isScanning.value = true;
      const success = await bluetoothService.sendScanCommand('single');
      if (!success) {
        isScanning.value = false;
      }
    }

    const goBack = () => router.push('/tag-management')

    const addTag = async () => {
      if (!newTag.value.name || !newTag.value.uid) return
      if (globalTags.value.some(tag => tag.uid === newTag.value.uid)) {
        showError('该UID已登记')
        return
      }
      globalTags.value.unshift({ ...newTag.value })
      newTag.value = { name: '', uid: '' }
      await saveGlobalTags(globalTags.value)
      showSuccess('添加成功')
    }

    const renameTag = (tag) => {
      renameDialog.value = { visible: true, title: '重命名标签', value: tag.name, tag }
    }

    const confirmRename = async (newName) => {
      const tag = renameDialog.value.tag
      if (tag && newName !== tag.name) {
        tag.name = newName
        await saveGlobalTags(globalTags.value)
        showSuccess('已重命名')
      }
      renameDialog.value.visible = false
    }

    const showDeleteConfirm = async (uid) => {
      confirmDialog.value.deleteUid = uid
      
      const schedules = await readDataFromFile('schedules.json') || []
      let affectedSchedules = []
      schedules.forEach(s => {
        if (s.targetTags && s.targetTags.includes(uid)) {
          affectedSchedules.push(s.title)
        }
      })
      
      if (affectedSchedules.length > 0) {
         confirmDialog.value.message = `该标签正在被以下日程重点关注：${affectedSchedules.join('、')}。如果要删除，它也会从这些日程中自动移除。确定要删除吗？`
      } else {
         confirmDialog.value.message = '确定要删除这个标签吗？这将同时解除所有设备的关联。'
      }
      
      confirmDialog.value.visible = true
    }
    
    const confirmDelete = async () => {
      const uid = confirmDialog.value.deleteUid
      
      const schedules = await readDataFromFile('schedules.json') || []
      let changed = false
      schedules.forEach(s => {
        if (s.targetTags && s.targetTags.includes(uid)) {
          s.targetTags = s.targetTags.filter(t => t !== uid)
          changed = true
        }
      })
      if (changed) {
        await saveDataToFile('schedules.json', schedules)
      }

      globalTags.value = globalTags.value.filter(tag => tag.uid !== uid)
      const existingDeviceTags = await loadDeviceTags() || {}
      Object.keys(existingDeviceTags).forEach(deviceId => {
        existingDeviceTags[deviceId] = existingDeviceTags[deviceId].filter(tUid => tUid !== uid)
      })
      await saveDeviceTags(existingDeviceTags)
      await saveGlobalTags(globalTags.value)
      
      showSuccess('删除成功')
      confirmDialog.value.visible = false
    }

    const formatId = (id) => {
      if (!id) return '';
      return id.length > 12 ? id.substring(0, 6) + '...' + id.substring(id.length - 6) : id;
    }

    const triggerImageUpload = (uid) => {
      currentTagUidForImage.value = uid;
      if (fileInput.value) {
        fileInput.value.click();
      }
    }

    const onImageSelected = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const max_size = 200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > max_size) {
              height *= max_size / width;
              width = max_size;
            }
          } else {
            if (height > max_size) {
              width *= max_size / height;
              height = max_size;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          
          const base64Data = canvas.toDataURL('image/jpeg', 0.8);
          
          const tagIndex = globalTags.value.findIndex(t => t.uid === currentTagUidForImage.value);
          if (tagIndex !== -1) {
            globalTags.value[tagIndex].image = base64Data;
            saveGlobalTags(globalTags.value);
            showSuccess('照片上传成功');
          }
          
          // reset file input
          if (fileInput.value) fileInput.value.value = '';
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }

    return { globalTags, newTag, confirmDialog, renameDialog, goBack, addTag, renameTag, confirmRename, showDeleteConfirm, confirmDelete, cancelDelete: () => confirmDialog.value.visible = false, isScanning, scanForUid, formatId, fileInput, triggerImageUpload, onImageSelected }
  }
}
</script>

<style scoped>
.page-container {
  width: 100%;
  margin: 0 auto;
  padding: 32px 24px 80px 24px;
  background-color: var(--bg-card);
  flex: 1;
  min-height: 0;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32px;
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: var(--bg-card);
  margin: -32px -24px 32px -24px;
  padding: 24px 24px 16px 24px;
}
.back-btn { display: flex; align-items: center; gap: 6px; padding: 8px 12px 8px 0; background: transparent; border: none; color: var(--text-muted); font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.back-btn:hover { color: var(--text-main); transform: translateX(-2px); }
.page-title { font-size: 20px; font-weight: 700; color: var(--text-main); margin: 0; }
.header-action { width: 80px; }

.content { display: flex; flex-direction: column; gap: 32px; }

.section-card { background: var(--bg-card); border-radius: 20px; padding: 24px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03); border: 1px solid var(--border-color); }
.add-card { background: var(--bg-card); }
.card-header h3 { margin: 0; font-size: 18px; color: var(--text-main); }
.subtitle { margin: 4px 0 20px; font-size: 13px; color: var(--text-muted); }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
.input-group label { display: block; font-size: 13px; font-weight: 600; color: var(--text-main); margin-bottom: 8px; }
.input-group input { width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--border-color); background: var(--bg-page); color: var(--text-main); font-size: 14px; transition: all 0.2s; box-sizing: border-box; }
.input-group input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(255, 214, 0, 0.15); outline: none; }

.primary-btn { width: 100%; padding: 14px; border-radius: 12px; background: var(--primary); color: #000000; border: none; font-weight: 800; font-size: 15px; cursor: pointer; transition: all 0.2s; }
.primary-btn:hover:not(:disabled) {  box-shadow: 0 4px 16px rgba(255, 214, 0, 0.3); }
.primary-btn:disabled { background: var(--bg-page); color: var(--text-muted); cursor: not-allowed; }

.section-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.section-title-row h3 { font-size: 16px; color: var(--text-muted); margin: 0; }
.tag-count { font-size: 12px; background: var(--bg-page); padding: 4px 10px; border-radius: 20px; color: var(--text-muted); }

.tags-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
.tag-card { display: flex; align-items: center; gap: 12px; padding: 16px; background: var(--bg-card); border-radius: 16px; border: 1px solid var(--border-color); transition: all 0.2s; }
.tag-card:hover { border-color: var(--primary);  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.04); }
.tag-visual {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000;
  flex-shrink: 0;
  cursor: pointer;
  overflow: hidden;
  position: relative;
  border: 1px solid var(--border-color);
}

.tag-visual:active {
  opacity: 0.8;
}

.tag-image-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 14px;
}

.tag-icon {
  display: flex;
}
.tag-details { flex: 1; }
.tag-name { font-weight: 600; font-size: 15px; color: var(--text-main); margin-bottom: 2px; cursor: pointer; }
.tag-name:active { opacity: 0.5; }
.tag-uid { font-size: 12px; color: var(--text-muted); }

.action-btn-delete {
  padding: 6px 14px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  color: #e57373;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn-delete:active {
  color: #f44336;
}

.empty-state { text-align: center; padding: 48px 24px; background: var(--bg-card); border-radius: 20px; border: 2px dashed var(--border-color); color: var(--text-muted); }
.empty-icon { margin-bottom: 12px; display: flex; justify-content: center; opacity: 0.5; }
.empty-state p { margin: 0; font-weight: 600; color: var(--text-muted); }
.empty-hint { font-size: 12px; color: var(--text-muted); }

.text-btn.scan-uid-btn {
  float: right;
  background: none;
  border: none;
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  padding: 0;
  margin-top: -2px;
}
.text-btn.scan-uid-btn:hover {
  text-decoration: underline;
}
.text-btn.scan-uid-btn:disabled {
  color: #ccc;
  cursor: not-allowed;
  text-decoration: none;
}
@media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } .tags-grid { grid-template-columns: 1fr; } }
</style>