import axios from 'axios';

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY;
const API_HOST = import.meta.env.VITE_WEATHER_API_HOST;

const apiClient = axios.create({
  baseURL: `https://${API_HOST}`,
  params: {
    key: API_KEY
  },
  headers: {
    'Accept-Encoding': 'gzip'
  }
});

/**
 * 搜索城市或通过经纬度搜索地理位置
 * @param {string} location 城市名或 "经度,纬度"
 * @returns {Promise<Object|null>} 城市信息
 */
export const lookupCity = async (location) => {
  try {
    const response = await apiClient.get('/geo/v2/city/lookup', {
      params: { location }
    });
    
    if (response.data.code === '200' && response.data.location && response.data.location.length > 0) {
      return response.data.location[0];
    }
    return null;
  } catch (error) {
    console.error('City lookup failed:', error);
    return null;
  }
};

/**
 * 获取实时天气
 * @param {string} locationId 城市ID或 "经度,纬度"
 * @returns {Promise<Object|null>} 天气信息
 */
export const getWeatherNow = async (locationId) => {
  try {
    const response = await apiClient.get('/v7/weather/now', {
      params: { location: locationId }
    });
    
    if (response.data.code === '200') {
      return response.data.now;
    }
    return null;
  } catch (error) {
    console.error('Fetch weather now failed:', error);
    return null;
  }
};

const WEATHER_CACHE_KEY = 'bagpal_weather_cache';
const CACHE_DURATION = 20 * 60 * 1000; // 20分钟缓存，平衡数据新鲜度与额度消耗

/**
 * 获取未来几天天气预报 (用于 AI Agent 调度)
 * @param {string} location 城市名
 * @param {number} days 天数 (3, 7, 15, 30)
 * @param {Array<string>} targetDates 想要筛选的具体日期列表，格式YYYY-MM-DD
 */
export const getWeatherForecast = async (location, days = 3, targetDates = null) => {
  try {
    const cityInfo = await lookupCity(location);
    if (!cityInfo) return null;

    // 根据目标日期自动扩展查询范围，QWeather 支持 3, 7, 15, 30
    let validDays = [3, 7, 15, 30].includes(days) ? days : 3;
    
    // 如果指定了目标日期，则智能选择能覆盖所有日期的最小查询天数
    if (targetDates && targetDates.length > 0) {
      const now = new Date();
      const maxDate = new Date(Math.max(...targetDates.map(d => new Date(d))));
      const diffDays = Math.ceil((maxDate - now) / (1000 * 60 * 60 * 24));
      
      if (diffDays <= 3) validDays = 3;
      else if (diffDays <= 7) validDays = 7;
      else if (diffDays <= 15) validDays = 15;
      else validDays = 30;
    }

    const response = await apiClient.get(`/v7/weather/${validDays}d`, {
      params: { location: cityInfo.id }
    });

    if (response.data.code === '200' && response.data.daily) {
      let result = response.data.daily;
      
      // 如果提供了目标日期，进行前端过滤以节省 AI Token
      if (targetDates && targetDates.length > 0) {
        result = result.filter(d => targetDates.includes(d.fxDate));
      }

      // 过滤和映射必要信息
      return result.map(d => ({
        fxDate: d.fxDate,
        dayRange: `${d.tempMin}°C ~ ${d.tempMax}°C`,
        weather: `${d.textDay}${getWeatherIcon(d.iconDay)}`,
        wind: `${d.windDirDay}${d.windScaleDay}级`,
        uv: `紫外线${d.uvIndex}`
      }));
    }
    return null;
  } catch (error) {
    console.error('Fetch weather forecast failed:', error);
    return null;
  }
};

/**
 * 获取天气并映射为 HomeView 期望的格式 (带 20 分钟本地缓存)
 * @param {string} location "经度,纬度" 或 "城市名"
 */
export const getWeatherForDisplay = async (location) => {
  try {
    // 1. 尝试从本地持久化存储加载缓存
    const savedCache = localStorage.getItem(WEATHER_CACHE_KEY);
    if (savedCache) {
      const { data, timestamp, query } = JSON.parse(savedCache);
      const isExpired = Date.now() - timestamp > CACHE_DURATION;
      
      // 如果查询词匹配且未过期，直接返回缓存
      if (query === location && !isExpired) {
        console.log('Using cached weather data for:', location);
        return data;
      }
    }
  } catch (e) {
    console.warn('Weather cache load failed:', e);
  }

  // 2. 缓存失效或不存在，发起真实网络请求
  console.log('Fetching fresh weather data from API for:', location);
  
  // QWeather lookup 支持经纬度(lon,lat) 或 城市名关键词
  const cityInfo = await lookupCity(location);
  if (!cityInfo) return null;

  const now = await getWeatherNow(cityInfo.id);
  if (!now) return null;

  const result = {
    cityName: cityInfo.name,
    main: {
      temp: parseFloat(now.temp),
      feels_like: parseFloat(now.feelsLike),
      humidity: parseInt(now.humidity)
    },
    weather: [{
      icon: getWeatherIcon(now.icon),
      description: now.text
    }],
    updateTime: now.obsTime
  };

  // 3. 将成功获取的数据写入缓存
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({
      data: result,
      timestamp: Date.now(),
      query: location
    }));
  } catch (e) {
    console.warn('Weather cache save failed:', e);
  }

  return result;
};

const getWeatherIcon = (iconCode) => {
  const iconMap = {
    '100': '☀️', // 晴
    '101': '⛅', // 多云
    '102': '☁️', // 阴
    '103': '☁️', // 阴
    '104': '☁️', // 阴
    '150': '🌙', // 晴
    '151': '⛅', // 多云
    '152': '☁️', // 阴
    '153': '☁️', // 阴
    '300': '🌧️', // 阵雨
    '301': '🌧️', // 强阵雨
    '302': '⛈️', // 雷阵雨
    '303': '⛈️', // 强雷阵雨
    '304': '⛈️', // 雷阵雨伴有冰雹
    '305': '🌧️', // 小雨
    '306': '🌧️', // 中雨
    '307': '🌧️', // 大雨
    '308': '🌧️', // 极端降雨
    '309': '🌧️', // 大暴雨
    '310': '🌧️', // 暴雨
    '311': '🌧️', // 大暴雨
    '312': '🌧️', // 特大暴雨
    '313': '🌧️', // 冻雨
    '314': '🌧️', // 小到中雨
    '315': '🌧️', // 中到大雨
    '316': '🌧️', // 大到暴雨
    '317': '🌧️', // 暴雨到大暴雨
    '318': '🌧️', // 大暴雨到特大暴雨
    '350': '🌧️', // 阵雨
    '351': '🌧️', // 强阵雨
    '399': '🌧️', // 雨
    '400': '❄️', // 小雪
    '401': '❄️', // 中雪
    '402': '❄️', // 大雪
    '403': '❄️', // 暴雪
    '404': '❄️', // 雨夹雪
    '405': '❄️', // 雨雪
    '406': '❄️', // 阵雨夹雪
    '407': '❄️', // 阵雪
    '408': '❄️', // 小到中雪
    '409': '❄️', // 中到大雪
    '410': '❄️', // 大到暴雪
    '456': '❄️', // 阵雨夹雪
    '457': '❄️', // 阵雪
    '499': '❄️', // 雪
    '500': '🌫️', // 薄雾
    '501': '🌫️', // 雾
    '502': '🌫️', // 霾
    '503': '🌫️', // 扬沙
    '504': '🌫️', // 沙尘暴
    '507': '🌫️', // 强沙尘暴
    '508': '🌫️', // 极端沙尘暴
    '509': '🌫️', // 浓雾
    '510': '🌫️', // 强浓雾
    '511': '🌫️', // 中度霾
    '512': '🌫️', // 重度霾
    '513': '🌫️', // 严重霾
    '514': '🌫️', // 大雾
    '515': '🌫️', // 特强浓雾
    '900': '⚠️', // 未知
    '901': '🌬️', // 龙卷风
    '999': '⚠️'  // 未知
  };
  return iconMap[iconCode] || '🌥️';
};
