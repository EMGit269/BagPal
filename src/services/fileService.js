import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { DEFAULT_TAGS, DEFAULT_DEVICES } from './defaults';

// 文件名
const DEVICES_FILE = 'devices.json';
const GLOBAL_TAGS_FILE = 'global_tags.json';
const DEVICE_TAGS_FILE = 'device_tags.json';
const DEV_DATA_FILE = 'dev_data.json';
const CURRENT_DATA_FILE = 'current_dev_data.json';

// 检查是否在Web平台
const isWeb = Capacitor.getPlatform() === 'web';

// 保存数据到本地文件
export const saveDataToFile = async (fileName, data) => {
  try {
    const content = JSON.stringify(data, null, 2);
    
    // Web平台使用localStorage作为备选方案
    if (isWeb) {
      localStorage.setItem(fileName, content);
      console.log(`Data saved to localStorage: ${fileName}`);
      return true;
    }
    
    // 移动平台使用Filesystem
    await Filesystem.writeFile({
      path: fileName,
      data: content,
      directory: Directory.Documents,
      recursive: true,
      encoding: Encoding.UTF8
    });
    console.log(`Data saved to ${fileName}`);
    return true;
  } catch (error) {
    console.error('Error saving data to file:', error);
    // 出错时尝试使用localStorage作为备选
    try {
      const content = JSON.stringify(data, null, 2);
      localStorage.setItem(fileName, content);
      console.log(`Fallback: Data saved to localStorage: ${fileName}`);
      return true;
    } catch (localError) {
      console.error('Fallback to localStorage failed:', localError);
      return false;
    }
  }
};

// 从本地文件读取数据
export const readDataFromFile = async (fileName) => {
  try {
    // Web平台使用localStorage作为备选方案
    if (isWeb) {
      const data = localStorage.getItem(fileName);
      if (data) {
        console.log(`Data loaded from localStorage: ${fileName}`);
        return JSON.parse(data);
      }
      return null;
    }
    
    // 移动平台使用Filesystem
    const result = await Filesystem.readFile({
      path: fileName,
      directory: Directory.Documents,
      encoding: Encoding.UTF8
    });
    console.log(`Data loaded from ${fileName}`);
    return JSON.parse(result.data);
  } catch (error) {
    console.error('Error reading data from file:', error);
    // 出错时尝试使用localStorage作为备选
    try {
      const data = localStorage.getItem(fileName);
      if (data) {
        console.log(`Fallback: Data loaded from localStorage: ${fileName}`);
        return JSON.parse(data);
      }
    } catch (localError) {
      console.error('Fallback to localStorage failed:', localError);
    }
    return null;
  }
};

// 保存设备数据
export const saveDevices = async (devices) => {
  return await saveDataToFile(DEVICES_FILE, devices);
};

// 读取设备数据
export const loadDevices = async () => {
  const devices = await readDataFromFile(DEVICES_FILE);
  if (!Array.isArray(devices) || devices.length === 0) {
    return DEFAULT_DEVICES;
  }
  return devices;
};

// 保存全局标签数据
export const saveGlobalTags = async (globalTags) => {
  return await saveDataToFile(GLOBAL_TAGS_FILE, globalTags);
};

// 读取全局标签数据
export const loadGlobalTags = async () => {
  const globalTags = await readDataFromFile(GLOBAL_TAGS_FILE);
  if (!Array.isArray(globalTags) || globalTags.length === 0) {
    return DEFAULT_TAGS;
  }
  return globalTags;
};

// 保存设备标签数据（设备ID到标签UIDs的映射）
export const saveDeviceTags = async (deviceTags) => {
  return await saveDataToFile(DEVICE_TAGS_FILE, deviceTags);
};

// 读取设备标签数据
export const loadDeviceTags = async () => {
  const deviceTags = await readDataFromFile(DEVICE_TAGS_FILE);
  return deviceTags || {};
};

// 检查文件是否存在
export const fileExists = async (fileName) => {
  try {
    // Web平台使用localStorage
    if (isWeb) {
      return localStorage.getItem(fileName) !== null;
    }
    
    // 移动平台使用Filesystem
    await Filesystem.stat({
      path: fileName,
      directory: Directory.Documents
    });
    return true;
  } catch (error) {
    return false;
  }
};

// 删除文件
export const deleteFile = async (fileName) => {
  try {
    // Web平台使用localStorage
    if (isWeb) {
      localStorage.removeItem(fileName);
      console.log(`File ${fileName} deleted from localStorage`);
      return true;
    }
    
    // 移动平台使用Filesystem
    await Filesystem.deleteFile({
      path: fileName,
      directory: Directory.Documents
    });
    console.log(`File ${fileName} deleted`);
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    // 出错时尝试使用localStorage作为备选
    try {
      localStorage.removeItem(fileName);
      console.log(`Fallback: File ${fileName} deleted from localStorage`);
      return true;
    } catch (localError) {
      console.error('Fallback to localStorage failed:', localError);
      return false;
    }
  }
};

// 加载开发数据
export const loadDevData = async () => {
  const data = await readDataFromFile(DEV_DATA_FILE);
  return data || [];
};

// 保存开发数据
export const saveDevData = async (data) => {
  return await saveDataToFile(DEV_DATA_FILE, data);
};

// 加载当前选中的开发数据
export const loadCurrentDevData = async () => {
  const data = await readDataFromFile(CURRENT_DATA_FILE);
  if (data) {
    return data.currentId;
  }
  return null;
};

// 保存当前选中的开发数据
export const saveCurrentDevData = async (currentId) => {
  return await saveDataToFile(CURRENT_DATA_FILE, { currentId });
};

// 加载扫描日志
export const loadScanLogs = async () => {
  const logs = await readDataFromFile('scan_logs.json');
  return logs || [];
};

// 加载日程
export const loadSchedules = async () => {
  const data = await readDataFromFile('schedules.json');
  return data || [];
};

// 保存日程
export const saveSchedules = async (schedules) => {
  return await saveDataToFile('schedules.json', schedules);
};
