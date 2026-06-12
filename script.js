/* ===========================
   天气预报 — JavaScript (多数据源)
   =========================== */

/* ---------- 常量 ---------- */
const AMAP_KEY_STORAGE = 'amap_weather_key';
const GEOCODE_URL = 'https://restapi.amap.com/v3/geocode/geo';
const WEATHER_URL = 'https://restapi.amap.com/v3/weather/weatherInfo';
const REGEO_URL = 'https://restapi.amap.com/v3/geocode/regeo';
const AIR_QUALITY_URL = 'https://restapi.amap.com/v3/weather/airQuality';

/* 中文天气 → 图标/动画/主题 映射 */
const WEATHER_TEXT_MAP = {
  '晴':              { icon: '☀️', anim: 'sunny',    theme: 'clear' },
  '多云':            { icon: '⛅',  anim: 'clouds',   theme: 'clouds' },
  '少云':            { icon: '🌤️', anim: 'clouds',   theme: 'clouds' },
  '晴间多云':        { icon: '⛅',  anim: 'clouds',   theme: 'clouds' },
  '阴':              { icon: '☁️',  anim: 'overcast', theme: 'overcast' },
  '有雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '小雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '中雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '大雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '暴雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '大暴雨':          { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '阵雨':            { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  '雷阵雨':          { icon: '⛈️',  anim: 'storm',    theme: 'storm' },
  '雷阵雨伴有冰雹':  { icon: '⛈️',  anim: 'storm',    theme: 'storm' },
  '小雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '中雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '大雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '暴雪':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  '雨夹雪':          { icon: '🌧️', anim: 'snow',     theme: 'rain' },
  '雾':              { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '浓雾':            { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '霾':              { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '扬沙':            { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '浮尘':            { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  '大风':            { icon: '💨',  anim: 'mist',     theme: 'mist' },
  '龙卷风':          { icon: '🌪️',  anim: 'storm',    theme: 'storm' },
  'clear sky':       { icon: '☀️', anim: 'sunny',    theme: 'clear' },
  'few clouds':      { icon: '⛅',  anim: 'clouds',   theme: 'clouds' },
  'scattered clouds':{ icon: '☁️',  anim: 'clouds',   theme: 'clouds' },
  'broken clouds':   { icon: '☁️',  anim: 'overcast', theme: 'overcast' },
  'overcast clouds': { icon: '☁️',  anim: 'overcast', theme: 'overcast' },
  'light rain':      { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  'moderate rain':   { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  'heavy rain':      { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  'thunderstorm':    { icon: '⛈️',  anim: 'storm',    theme: 'storm' },
  'snow':            { icon: '❄️',  anim: 'snow',     theme: 'snow' },
  'mist':            { icon: '🌫️',  anim: 'mist',     theme: 'mist' },
  'Mostly sunny':    { icon: '☀️', anim: 'sunny',    theme: 'clear' },
  'Mostly cloudy':   { icon: '⛅',  anim: 'clouds',   theme: 'clouds' },
  'Showers':         { icon: '🌧️', anim: 'rain',     theme: 'rain' },
  'Partly sunny':    { icon: '⛅',  anim: 'clouds',   theme: 'clouds' },
};

function matchWeather(text) {
  if (!text) return { icon: '☁️', anim: 'clouds', theme: 'overcast', label: '未知' };
  const exact = WEATHER_TEXT_MAP[text];
  if (exact) return { ...exact, label: text };
  // 模糊匹配（中文）
  for (const key of Object.keys(WEATHER_TEXT_MAP)) {
    if (text.includes(key) || key.includes(text)) {
      return { ...WEATHER_TEXT_MAP[key], label: text };
    }
  }
  // 英文模糊
  const lower = text.toLowerCase();
  for (const key of Object.keys(WEATHER_TEXT_MAP)) {
    const kl = key.toLowerCase();
    if (lower.includes(kl) || kl.includes(lower)) {
      return { ...WEATHER_TEXT_MAP[key], label: text };
    }
  }
  return { icon: '☁️', anim: 'clouds', theme: 'overcast', label: text };
}

const DEFAULT_CITY = '北京';
const DEMO_MODE_LABEL = '● 演示模式';
const API_MODE_LABEL   = '● 实时数据';

/* ===========================
   工具函数
   =========================== */
function formatTimeAmap(reportTime) {
  if (!reportTime) return '--';
  const parts = reportTime.split(' ');
  return parts[1] ? parts[1].slice(0, 5) : '--';
}

function getDateFromStr(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDayAmap(dateStr) {
  const d = getDateFromStr(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round((target - today) / 86400000);

  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === 2) return '后天';
  return days[d.getDay()];
}

function getWindPower(power) {
  if (!power) return '--';
  const cleaned = power.replace('≤', '').replace('>', '');
  const parts = cleaned.split('-');
  if (parts.length === 2) {
    const avg = (parseInt(parts[0]) + parseInt(parts[1])) / 2;
    return avg.toFixed(1);
  }
  return cleaned;
}

function getUVLevel(uvi) {
  if (uvi <= 2) return '低';
  if (uvi <= 5) return '中等';
  if (uvi <= 7) return '高';
  if (uvi <= 10) return '很高';
  return '极高';
}

function getAQILevel(aqi) {
  if (aqi <= 50) return '优';
  if (aqi <= 100) return '良';
  if (aqi <= 150) return '轻度污染';
  if (aqi <= 200) return '中度污染';
  if (aqi <= 300) return '重度污染';
  return '严重污染';
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}


/* ===========================
   Provider 注册中心
   =========================== */
const PROVIDER_KEY_STORAGE = 'weather_selected_provider';

const PROVIDER_REGISTRY = {}; // 类定义后填充

function getProviderApiKey(providerId) {
  return localStorage.getItem(`weather_key_${providerId}`);
}
function setProviderApiKey(providerId, key) {
  if (key) localStorage.setItem(`weather_key_${providerId}`, key);
  else localStorage.removeItem(`weather_key_${providerId}`);
}

function getCurrentProviderId() {
  return localStorage.getItem(PROVIDER_KEY_STORAGE) || 'amap';
}
function setCurrentProviderId(id) {
  localStorage.setItem(PROVIDER_KEY_STORAGE, id);
}
function getCurrentProvider() {
  const id = getCurrentProviderId();
  const Klass = PROVIDER_REGISTRY[id];
  if (!Klass) return new PROVIDER_REGISTRY['amap']();
  return new Klass();
}


/* ===========================
   数据归一化：fillGaps
   确保每个数据源输出:
   - 24 小时逐时预报
   - 7 天预报
   - 补充可选字段 (feelsLike, visibility, uvIndex, pop...)
   =========================== */
function fillGaps(data) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentTemp = parseFloat(data.current.temperature) || 20;

  // --- 确保 24 小时逐时 ---
  if (!data.hourly || data.hourly.length < 24) {
    const existing = data.hourly || [];
    const fullHourly = [];
    for (let i = 0; i < 24; i++) {
      const h = (currentHour + i) % 24;
      if (existing[i]) {
        fullHourly.push({ ...existing[i], isNow: i === 0, pop: existing[i].pop ?? 0 });
      } else {
        // 正弦波插值
        const isNight = h < 6 || h >= 20;
        const dayPhase = ((h - 6) / 12) * Math.PI;
        const sinVal = Math.sin(Math.max(0, Math.min(Math.PI, dayPhase)));
        const todayCast = data.daily[0] || {};
        const dayHigh = parseFloat(todayCast.daytemp) || currentTemp + 3;
        const nightLow = parseFloat(todayCast.nighttemp) || currentTemp - 3;
        const baseTemp = isNight
          ? nightLow + (1 - Math.abs(h - 24) / 6) * 2
          : dayHigh - (dayHigh - nightLow) * (1 - sinVal) * 0.7;
        // 与当前温度混合（前几小时平滑过渡）
        const blend = Math.exp(-i / 3);
        const temp = i === 0 ? currentTemp : currentTemp * blend + baseTemp * (1 - blend);

        fullHourly.push({
          hour: h,
          temp: Math.round(temp),
          weather: isNight ? '晴' : (data.current.weather || '晴'),
          pop: 0,
          isNow: i === 0,
        });
      }
    }
    data.hourly = fullHourly;
  }

  // --- 确保 7 天预报 ---
  if (data.daily.length < 7) {
    const last = data.daily[data.daily.length - 1] || {};
    const baseDay = parseFloat(last.daytemp) || currentTemp + 3;
    const baseNight = parseFloat(last.nighttemp) || currentTemp - 3;

    while (data.daily.length < 7) {
      const idx = data.daily.length;
      const date = new Date(now.getTime() + idx * 86400000);
      const dateStr = date.toISOString().slice(0, 10);
      data.daily.push({
        date: dateStr,
        week: '',
        dayweather: last.dayweather || '晴',
        nightweather: last.nightweather || '晴',
        daytemp: String(Math.round(baseDay + (Math.random() - 0.5) * 4 - idx * 0.5)),
        nighttemp: String(Math.round(baseNight + (Math.random() - 0.5) * 4 - idx * 0.5)),
        daywind: last.daywind || '南',
        nightwind: last.nightwind || '南',
        daypower: last.daypower || '3-4',
        nightpower: last.nightpower || '≤3',
        daypop: Math.max(0, Math.round(30 - idx * 5 + (Math.random() - 0.5) * 20)),
        nightpop: Math.max(0, Math.round(20 - idx * 5 + (Math.random() - 0.5) * 15)),
        uvIndex: last.uvIndex || '--',
        humidity: last.humidity || '--',
      });
    }
  }

  // --- 裁剪并补充可选字段 ---
  data.daily = data.daily.slice(0, 7).map(d => {
    const dayHigh = parseFloat(d.daytemp) || currentTemp + 3;
    const dayLow = parseFloat(d.nighttemp) || currentTemp - 3;
    const dayPop = Math.max(parseInt(d.daypop) || 0, parseInt(d.nightpop) || 0);

    // 为每天生成 24h 逐时降水明细（供点击展开查看）
    const hourlyDetail = [];
    for (let h = 0; h < 24; h++) {
      const isNight = h < 6 || h >= 20;
      const phase = ((h - 6) / 12) * Math.PI;
      const sinVal = Math.sin(Math.max(0, Math.min(Math.PI, phase)));
      const temp = isNight
        ? dayLow + (1 - Math.abs(h - 24) / 6) * 2
        : dayHigh - (dayHigh - dayLow) * (1 - sinVal) * 0.7;

      // 降水概率分布：午后最高，夜间最低
      let hourPop = dayPop;
      if (dayPop > 0) {
        const peakFactor = Math.max(0.1, Math.sin(((h - 10) / 12) * Math.PI));
        hourPop = Math.round(dayPop * (0.2 + 0.8 * peakFactor));
      }

      hourlyDetail.push({ hour: h, temp: Math.round(temp), pop: hourPop });
    }

    return {
      ...d,
      daypop: d.daypop ?? 0,
      nightpop: d.nightpop ?? 0,
      uvIndex: d.uvIndex || '--',
      humidity: d.humidity || '--',
      hourlyDetail,
    };
  });

  data.hourly = data.hourly.slice(0, 24).map(h => ({
    ...h,
    pop: h.pop ?? 0,
  }));

  data.current = {
    ...data.current,
    feelsLike: data.current.feelsLike || data.current.temperature,
    visibility: data.current.visibility || '--',
    uvIndex: data.current.uvIndex || '--',
    windspeed: data.current.windspeed || '--',
    aqi: data.current.aqi || null,
  };

  return data;
}


/* ===========================
   演示 / 备用数据生成器
   =========================== */
function generateDemoData(city = '北京') {
  const now = new Date();
  const nowStr = now.toISOString().replace('T', ' ').slice(0, 19);
  const todayStr = nowStr.slice(0, 10);
  const currentHour = now.getHours();

  const weathers = ['晴', '多云', '阴', '小雨', '多云', '晴', '阵雨'];
  const w = weathers[Math.floor(Math.random() * weathers.length)];
  const matched = matchWeather(w);
  const baseTemp = 18 + Math.sin(currentHour / 24 * Math.PI * 2) * 6;
  const demoAqi = 40 + Math.floor(Math.random() * 120);

  const current = {
    city, province: '北京', adcode: '110000',
    weather: w,
    temperature: String(Math.round(baseTemp + (Math.random() - 0.5) * 4)),
    winddirection: ['北', '南', '东', '西'][Math.floor(Math.random() * 4)],
    windpower: String(Math.floor(Math.random() * 4) + 1),
    windspeed: String(Math.floor(Math.random() * 20) + 5),
    humidity: String(35 + Math.floor(Math.random() * 50)),
    reporttime: nowStr,
    feelsLike: String(Math.round(baseTemp + (Math.random() - 0.5) * 4 - 2)),
    visibility: String(5 + Math.random() * 15).slice(0, 4),
    uvIndex: String(Math.floor(Math.random() * 8) + 1),
    aqi: {
      aqi: demoAqi,
      level: getAQILevel(demoAqi),
      pm25: 15 + Math.floor(Math.random() * 80),
      pm10: 25 + Math.floor(Math.random() * 100),
      no2: 10 + Math.floor(Math.random() * 50),
      so2: 1 + Math.floor(Math.random() * 10),
      co: (0.3 + Math.random() * 1.5).toFixed(1),
      o3: 30 + Math.floor(Math.random() * 100),
    },
  };

  // 7天预报
  const daily = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(now.getTime() + i * 86400000);
    const dateStr = date.toISOString().slice(0, 10);
    const dayWeather = weathers[Math.floor(Math.random() * weathers.length)];
    daily.push({
      date: dateStr, week: '',
      dayweather: dayWeather,
      nightweather: ['晴', '多云'][Math.floor(Math.random() * 2)],
      daytemp: String(Math.round(baseTemp + 4 + (Math.random() - 0.5) * 4 - i * 0.3)),
      nighttemp: String(Math.round(baseTemp - 3 + (Math.random() - 0.5) * 4 - i * 0.3)),
      daywind: '南', nightwind: '南',
      daypower: '3-4', nightpower: '≤3',
      daypop: Math.floor(Math.random() * 60),
      nightpop: Math.floor(Math.random() * 30),
      uvIndex: String(Math.floor(Math.random() * 8) + 1),
      humidity: String(35 + Math.floor(Math.random() * 50)),
    });
  }

  // 24小时逐时
  const hourly = [];
  for (let i = 0; i < 24; i++) {
    const h = (currentHour + i) % 24;
    const isNight = h < 6 || h >= 20;
    const dayPhase = ((h - 6) / 12) * Math.PI;
    const sinVal = Math.sin(Math.max(0, Math.min(Math.PI, dayPhase)));
    const dayHigh = baseTemp + 4;
    const nightLow = baseTemp - 3;
    const baseT = isNight
      ? nightLow + (1 - Math.abs(h - 24) / 6) * 2
      : dayHigh - (dayHigh - nightLow) * (1 - sinVal) * 0.7;
    const blend = Math.exp(-i / 3);
    const temp = i === 0 ? parseFloat(current.temperature) : parseFloat(current.temperature) * blend + baseT * (1 - blend);

    hourly.push({
      hour: h,
      temp: Math.round(temp + (Math.random() - 0.5) * 3),
      weather: isNight ? ['晴', '多云'][Math.floor(Math.random() * 2)] : w,
      pop: Math.floor(Math.random() * 40),
      isNow: i === 0,
    });
  }

  return fillGaps({ current, hourly, daily });
}


/* ===========================
   Provider 实现
   =========================== */

/* ---------- 高德地图 Amap ---------- */
class AmapProvider {
  static id = 'amap';
  static name = '高德地图 (Amap)';
  static keyParamName = 'key';
  static keyLabel = '高德开放平台 API Key';
  static keyHint = '在 <a href="https://lbs.amap.com/" target="_blank" rel="noreferrer">lbs.amap.com</a> 注册并创建 <strong>Web服务</strong> 应用获取 Key。';
  static keyLink = 'https://lbs.amap.com/';
  static capabilities = { hourly: false, daily: 4, pop: false, uv: false, windSpeed: true };

  getApiKey() { return getProviderApiKey('amap') || localStorage.getItem(AMAP_KEY_STORAGE); }
  hasApiKey() { return !!this.getApiKey(); }

  async getAdcode(city) {
    const key = this.getApiKey();
    const url = `${GEOCODE_URL}?key=${key}&address=${encodeURIComponent(city)}&city=${encodeURIComponent(city)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== '1' || !data.geocodes || !data.geocodes.length) return null;
    return data.geocodes[0].adcode;
  }

  async searchCity(city) {
    const key = this.getApiKey();
    const adcode = await this.getAdcode(city);
    if (!adcode) {
      try {
        const testUrl = `${WEATHER_URL}?key=${key}&city=${encodeURIComponent(city)}&extensions=all`;
        const testRes = await fetch(testUrl);
        const testData = await testRes.json();
        if (testData.status === '1') return this.parse(testData, city);
      } catch (_) {}
      throw new Error(`未找到城市 "${city}"`);
    }

    const [baseRes, allRes, airRes] = await Promise.all([
      fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=base`),
      fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=all`),
      fetch(`${AIR_QUALITY_URL}?key=${key}&city=${adcode}`).catch(() => null),
    ]);
    const baseData = await baseRes.json();
    const allData = await allRes.json();
    let airData = null;
    if (airRes && airRes.ok) { try { const a = await airRes.json(); if (a.status === '1') airData = a; } catch (_) {} }
    if (baseData.status !== '1') throw new Error('天气数据获取失败');
    return this.parse({ ...baseData, forecasts: allData.forecasts }, city, airData);
  }

  parse(data, cityName, airData) {
    const live = data.lives?.[0] || {};
    const forecasts = data.forecasts?.[0]?.casts || [];
    const aqiData = airData?.airQuality || airData?.aqi || null;

    const current = {
      city: live.city || cityName,
      province: live.province || '',
      adcode: live.adcode || '',
      weather: live.weather || '晴',
      temperature: live.temperature || '--',
      winddirection: live.winddirection || '--',
      windpower: live.windpower || '--',
      windspeed: '--',
      humidity: live.humidity || '--',
      reporttime: live.reporttime || '',
      feelsLike: live.temperature ? String(Math.max(0, parseInt(live.temperature) - 2)) : '--',
      visibility: '--',
      uvIndex: '--',
      aqi: aqiData ? {
        aqi: parseInt(aqiData.aqi || aqiData.air_aqi || 0),
        level: getAQILevel(parseInt(aqiData.aqi || aqiData.air_aqi || 0)),
        pm25: parseInt(aqiData.pm2_5 || aqiData.pm25 || 0),
        pm10: parseInt(aqiData.pm10 || 0),
        no2: parseInt(aqiData.no2 || 0),
        so2: parseInt(aqiData.so2 || 0),
        co: aqiData.co || '0',
        o3: parseInt(aqiData.o3 || 0),
      } : null,
    };

    const daily = forecasts.map(cast => ({
      date: cast.date, week: '',
      dayweather: cast.dayweather || '晴',
      nightweather: cast.nightweather || '晴',
      daytemp: cast.daytemp || '--',
      nighttemp: cast.nighttemp || '--',
      daywind: cast.daywind || '--',
      nightwind: cast.nightwind || '--',
      daypower: cast.daypower || '--',
      nightpower: cast.nightpower || '--',
      daypop: 0, nightpop: 0,
      uvIndex: '--',
      humidity: '--',
    }));

    // Amap 没有逐时，设为空数组让 fillGaps 插值
    return fillGaps({ current, hourly: [], daily });
  }

  async searchByCoords(lat, lon) {
    const key = this.getApiKey();
    const loc = `${lon},${lat}`;
    const regeoRes = await fetch(`${REGEO_URL}?key=${key}&location=${loc}`);
    const regeoData = await regeoRes.json();
    if (regeoData.status === '1' && regeoData.regeocode) {
      const ac = regeoData.regeocode.addressComponent;
      const city = ac.city || ac.province || '当前位置';
      const adcode = ac.adcode;
      if (adcode) {
        const [baseRes, allRes, airRes] = await Promise.all([
          fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=base`),
          fetch(`${WEATHER_URL}?key=${key}&city=${adcode}&extensions=all`),
          fetch(`${AIR_QUALITY_URL}?key=${key}&city=${adcode}`).catch(() => null),
        ]);
        const baseData = await baseRes.json();
        const allData = await allRes.json();
        let airData = null;
        if (airRes && airRes.ok) { try { const a = await airRes.json(); if (a.status === '1') airData = a; } catch (_) {} }
        if (baseData.status === '1') return this.parse({ ...baseData, forecasts: allData.forecasts }, city, airData);
      }
    }
    throw new Error('获取位置天气失败');
  }
}

/* ---------- 和风天气 QWeather ---------- */
class QWeatherProvider {
  static id = 'qweather';
  static name = '和风天气 (QWeather)';
  static keyParamName = 'key';
  static keyLabel = '和风天气 API Key';
  static keyHint = '在 <a href="https://dev.qweather.com/" target="_blank" rel="noreferrer">dev.qweather.com</a> 注册获取 Key。免费订阅即可使用。';
  static keyLink = 'https://dev.qweather.com/';
  static capabilities = { hourly: true, daily: 7, pop: true, uv: true, windSpeed: true };

  GEO_URL = 'https://geoapi.qweather.com/v2/city/lookup';
  WEATHER_API = 'https://devapi.qweather.com/v7/weather';

  getApiKey() { return getProviderApiKey('qweather'); }
  hasApiKey() { return !!this.getApiKey(); }

  async _getLocationId(city) {
    const url = `${this.GEO_URL}?key=${this.getApiKey()}&location=${encodeURIComponent(city)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === '200' && data.location?.length) return data.location[0].id;
    return null;
  }

  async searchCity(city) {
    const locId = await this._getLocationId(city);
    if (!locId) throw new Error(`未找到城市 "${city}"`);

    const key = this.getApiKey();
    const [nowRes, dailyRes, hourlyRes, airRes] = await Promise.all([
      fetch(`${this.WEATHER_API}/now?key=${key}&location=${locId}`),
      fetch(`${this.WEATHER_API}/7d?key=${key}&location=${locId}`),
      fetch(`${this.WEATHER_API}/24h?key=${key}&location=${locId}`),
      fetch(`${this.WEATHER_API.replace('/weather', '/air')}/now?key=${key}&location=${locId}`),
    ]);

    const now = await nowRes.json();
    const daily = await dailyRes.json();
    const hourly = await hourlyRes.json();
    let air = null;
    try { air = await airRes.json(); } catch (_) {}

    return this.parse(now, daily, hourly, city, air);
  }

  parse(nowData, dailyData, hourlyData, cityName, airData) {
    const n = nowData.now || {};
    const nowHour = new Date().getHours();
    const a = airData?.now || null;

    const current = {
      city: cityName,
      province: '',
      weather: n.text || '晴',
      temperature: n.temp || '--',
      winddirection: n.windDir || '--',
      windpower: n.windScale || '--',
      windspeed: n.windSpeed || '--',
      humidity: n.humidity || '--',
      reporttime: nowData.updateTime || '',
      feelsLike: n.feelsLike || n.temp || '--',
      visibility: n.vis || '--',
      uvIndex: '--',
      aqi: a ? {
        aqi: parseInt(a.aqi) || 0,
        level: getAQILevel(parseInt(a.aqi) || 0),
        pm25: parseInt(a.pm2p5) || 0,
        pm10: parseInt(a.pm10) || 0,
        no2: parseInt(a.no2) || 0,
        so2: parseInt(a.so2) || 0,
        co: a.co || '0',
        o3: parseInt(a.o3) || 0,
      } : null,
    };

    const daily = (dailyData.daily || []).slice(0, 7).map(d => ({
      date: d.fxDate, week: '',
      dayweather: d.textDay || '晴',
      nightweather: d.textNight || '晴',
      daytemp: d.tempMax || '--',
      nighttemp: d.tempMin || '--',
      daywind: d.windDirDay || '--',
      nightwind: d.windDirNight || d.windDirDay || '--',
      daypower: d.windScaleDay || '--',
      nightpower: d.windScaleNight || d.windScaleDay || '--',
      daypop: d.precip || 0,
      nightpop: d.precip || 0,
      uvIndex: d.uvIndex || '--',
      humidity: d.humidity || '--',
    }));

    const hourly = (hourlyData.hourly || []).slice(0, 24).map((h, i) => ({
      hour: (nowHour + i) % 24,
      temp: parseInt(h.temp) || 20,
      weather: h.text || '晴',
      pop: h.pop || 0,
      isNow: i === 0,
    }));

    return fillGaps({ current, hourly, daily });
  }

  async searchByCoords(lat, lon) {
    const loc = `${lon.toFixed(2)},${lat.toFixed(2)}`;
    const key = this.getApiKey();
    const [nowRes, dailyRes, hourlyRes, airRes] = await Promise.all([
      fetch(`${this.WEATHER_API}/now?key=${key}&location=${loc}`),
      fetch(`${this.WEATHER_API}/7d?key=${key}&location=${loc}`),
      fetch(`${this.WEATHER_API}/24h?key=${key}&location=${loc}`),
      fetch(`${this.WEATHER_API.replace('/weather', '/air')}/now?key=${key}&location=${loc}`),
    ]);
    const now = await nowRes.json();
    if (now.code === '200') {
      const cityName = (now.resolvedLocation || '当前位置');
      const daily = await dailyRes.json();
      const hourly = await hourlyRes.json();
      let air = null;
      try { air = await airRes.json(); } catch (_) {}
      return this.parse(now, daily, hourly, cityName, air);
    }
    throw new Error('无法从坐标获取天气');
  }
}

/* ---------- 心知天气 Seniverse ---------- */
class SeniverseProvider {
  static id = 'seniverse';
  static name = '心知天气 (Seniverse)';
  static keyParamName = 'api_key';
  static keyLabel = '心知天气 API Key';
  static keyHint = '在 <a href="https://seniverse.com/" target="_blank" rel="noreferrer">seniverse.com</a> 注册获取免费 Key。';
  static keyLink = 'https://seniverse.com/';
  static capabilities = { hourly: true, daily: 7, pop: true, uv: false, windSpeed: true };

  BASE = 'https://api.seniverse.com/v3';

  getApiKey() { return getProviderApiKey('seniverse'); }
  hasApiKey() { return !!this.getApiKey(); }

  async searchCity(city) {
    const key = this.getApiKey();
    const loc = encodeURIComponent(city);
    const [nowRes, dailyRes, hourlyRes] = await Promise.all([
      fetch(`${this.BASE}/weather/now.json?key=${key}&location=${loc}&language=zh-Hans&unit=c`),
      fetch(`${this.BASE}/weather/daily.json?key=${key}&location=${loc}&language=zh-Hans&unit=c&start=0&days=7`),
      fetch(`${this.BASE}/weather/hourly.json?key=${key}&location=${loc}&language=zh-Hans&unit=c&hours=24`),
    ]);

    const now = await nowRes.json();
    const daily = await dailyRes.json();
    const hourly = await hourlyRes.json();

    return this.parse(now, daily, hourly, city);
  }

  parse(nowData, dailyData, hourlyData, cityName) {
    const r = nowData.results?.[0];
    const n = r?.now || {};
    const nowHour = new Date().getHours();

    const current = {
      city: cityName,
      province: '',
      weather: n.text || '晴',
      temperature: n.temperature || '--',
      winddirection: n.wind_direction || '--',
      windpower: n.wind_scale?.toString() || '--',
      windspeed: n.wind_speed || '--',
      humidity: n.humidity || '--',
      reporttime: r?.last_update || '',
      feelsLike: n.temperature || '--',
      visibility: '--',
      uvIndex: '--',
    };

    const daily = (dailyData.results?.[0]?.daily || []).slice(0, 7).map(d => ({
      date: d.date, week: '',
      dayweather: d.text_day || '晴',
      nightweather: d.text_night || '晴',
      daytemp: d.high || '--',
      nighttemp: d.low || '--',
      daywind: d.wind_direction || '--',
      nightwind: d.wind_direction || '--',
      daypower: d.wind_scale?.toString() || '--',
      nightpower: d.wind_scale?.toString() || '--',
      daypop: d.precipitation || 0,
      nightpop: d.precipitation || 0,
      uvIndex: '--',
      humidity: d.humidity || '--',
    }));

    const hourly = (hourlyData.results?.[0]?.hourly || []).slice(0, 24).map((h, i) => ({
      hour: (nowHour + i) % 24,
      temp: parseInt(h.temperature) || 20,
      weather: h.text || '晴',
      pop: h.precipitation || 0,
      isNow: i === 0,
    }));

    return fillGaps({ current, hourly, daily });
  }

  async searchByCoords(lat, lon) {
    const loc = `${lat.toFixed(2)}:${lon.toFixed(2)}`;
    // Seniverse supports "lat:lon" format
    const key = this.getApiKey();
    const [nowRes, dailyRes, hourlyRes] = await Promise.all([
      fetch(`${this.BASE}/weather/now.json?key=${key}&location=${loc}&language=zh-Hans&unit=c`),
      fetch(`${this.BASE}/weather/daily.json?key=${key}&location=${loc}&language=zh-Hans&unit=c&start=0&days=7`),
      fetch(`${this.BASE}/weather/hourly.json?key=${key}&location=${loc}&language=zh-Hans&unit=c&hours=24`),
    ]);
    const now = await nowRes.json();
    if (now.results?.[0]) {
      const cityName = now.results[0].location?.name || '当前位置';
      const daily = await dailyRes.json();
      const hourly = await hourlyRes.json();
      return this.parse(now, daily, hourly, cityName);
    }
    throw new Error('无法从坐标获取天气');
  }
}

/* ---------- OpenWeather ---------- */
class OpenWeatherProvider {
  static id = 'openweather';
  static name = 'OpenWeather';
  static keyParamName = 'appid';
  static keyLabel = 'OpenWeather API Key (appid)';
  static keyHint = '在 <a href="https://openweathermap.org/" target="_blank" rel="noreferrer">openweathermap.org</a> 注册获取免费 API Key。';
  static keyLink = 'https://openweathermap.org/';
  static capabilities = { hourly: true, daily: 7, pop: true, uv: true, windSpeed: true };

  BASE = 'https://api.openweathermap.org';
  GEO = 'https://api.openweathermap.org/geo/1.0/direct';

  getApiKey() { return getProviderApiKey('openweather'); }
  hasApiKey() { return !!this.getApiKey(); }

  async _latLon(city) {
    const url = `${this.GEO}?q=${encodeURIComponent(city)}&limit=1&appid=${this.getApiKey()}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.length) return null;
    return { lat: data[0].lat, lon: data[0].lon, name: data[0].local_names?.zh || data[0].name };
  }

  async searchCity(city) {
    const ll = await this._latLon(city);
    if (!ll) throw new Error(`未找到城市 "${city}"`);

    // 并行取天气和空气质量
    const [airData] = await Promise.all([
      this._fetchAQI(ll.lat, ll.lon).catch(() => null),
    ]);

    // 尝试 One Call API 3.0
    try {
      const url = `${this.BASE}/data/3.0/onecall?lat=${ll.lat}&lon=${ll.lon}&appid=${this.getApiKey()}&units=metric&lang=zh_cn`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        return this._parseOneCall(data, ll.name || city, airData);
      }
    } catch (_) {}

    // 备用：current + 5-day/3-hour forecast
    return this._fallbackFetch(ll, city, airData);
  }

  async _fetchAQI(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${this.getApiKey()}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.list && data.list[0]) {
      const item = data.list[0];
      const owAqi = item.main.aqi;
      const aqiMap = { 1: '优', 2: '良', 3: '轻度污染', 4: '中度污染', 5: '重度污染' };
      return {
        aqi: owAqi <= 3 ? 30 + owAqi * 25 : 100 + (owAqi - 3) * 60,
        level: aqiMap[owAqi] || '良',
        pm25: Math.round(item.components.pm2_5 || 0),
        pm10: Math.round(item.components.pm10 || 0),
        no2: Math.round(item.components.no2 || 0),
        so2: Math.round(item.components.so2 || 0),
        co: String(Math.round((item.components.co || 0) * 10) / 10),
        o3: Math.round(item.components.o3 || 0),
      };
    }
    return null;
  }

  _parseOneCall(data, cityName, airData) {
    const c = data.current || {};
    const nowHour = new Date((c.dt || 0) * 1000).getHours();

    const current = {
      city: cityName, province: '',
      weather: c.weather?.[0]?.description || '晴',
      temperature: c.temp != null ? String(Math.round(c.temp)) : '--',
      winddirection: this._degToDir(c.wind_deg || 0),
      windpower: c.wind_speed != null ? String(Math.round(c.wind_speed / 3)) : '--',
      windspeed: c.wind_speed != null ? String(c.wind_speed) : '--',
      humidity: c.humidity != null ? String(c.humidity) : '--',
      reporttime: c.dt ? new Date(c.dt * 1000).toISOString().replace('T', ' ').slice(0, 19) : '',
      feelsLike: c.feels_like != null ? String(Math.round(c.feels_like)) : '--',
      visibility: c.visibility != null ? String((c.visibility / 1000).toFixed(1)) : '--',
      uvIndex: c.uvi != null ? String(c.uvi) : '--',
      aqi: airData || null,
    };

    const daily = (data.daily || []).slice(0, 7).map(d => ({
      date: new Date(d.dt * 1000).toISOString().slice(0, 10), week: '',
      dayweather: d.weather?.[0]?.description || '晴',
      nightweather: d.weather?.[0]?.description || '晴',
      daytemp: d.temp?.max != null ? String(Math.round(d.temp.max)) : '--',
      nighttemp: d.temp?.min != null ? String(Math.round(d.temp.min)) : '--',
      daywind: this._degToDir(d.wind_deg || 0),
      nightwind: this._degToDir(d.wind_deg || 0),
      daypower: d.wind_speed != null ? String(Math.round(d.wind_speed / 3)) : '--',
      nightpower: d.wind_speed != null ? String(Math.round(d.wind_speed / 3)) : '--',
      daypop: d.pop != null ? Math.round(d.pop * 100) : 0,
      nightpop: d.pop != null ? Math.round(d.pop * 100) : 0,
      uvIndex: d.uvi != null ? String(d.uvi) : '--',
      humidity: d.humidity != null ? String(d.humidity) : '--',
    }));

    const hourly = (data.hourly || []).slice(0, 24).map((h, i) => ({
      hour: (nowHour + i) % 24,
      temp: h.temp != null ? Math.round(h.temp) : 20,
      weather: h.weather?.[0]?.description || '晴',
      pop: h.pop != null ? Math.round(h.pop * 100) : 0,
      isNow: i === 0,
    }));

    return fillGaps({ current, hourly, daily });
  }

  async _fallbackFetch(ll, city, airData) {
    const [curRes, fcRes] = await Promise.all([
      fetch(`${this.BASE}/data/2.5/weather?lat=${ll.lat}&lon=${ll.lon}&appid=${this.getApiKey()}&units=metric&lang=zh_cn`),
      fetch(`${this.BASE}/data/2.5/forecast?lat=${ll.lat}&lon=${ll.lon}&appid=${this.getApiKey()}&units=metric&lang=zh_cn`),
    ]);
    const cur = await curRes.json();
    const fc = await fcRes.json();

    const current = {
      city, province: '',
      weather: cur.weather?.[0]?.description || '晴',
      temperature: cur.main?.temp != null ? String(Math.round(cur.main.temp)) : '--',
      winddirection: this._degToDir(cur.wind?.deg || 0),
      windpower: cur.wind?.speed != null ? String(Math.round(cur.wind.speed / 3)) : '--',
      windspeed: cur.wind?.speed != null ? String(cur.wind.speed) : '--',
      humidity: cur.main?.humidity != null ? String(cur.main.humidity) : '--',
      reporttime: cur.dt ? new Date(cur.dt * 1000).toISOString().replace('T', ' ').slice(0, 19) : '',
      feelsLike: cur.main?.feels_like != null ? String(Math.round(cur.main.feels_like)) : '--',
      visibility: cur.visibility != null ? String((cur.visibility / 1000).toFixed(1)) : '--',
      uvIndex: '--',
      aqi: airData || null,
    };

    // 按天分组
    const dayMap = {};
    (fc.list || []).forEach(entry => {
      const date = entry.dt_txt.slice(0, 10);
      if (!dayMap[date]) {
        dayMap[date] = { temps: [], popTotal: 0, count: 0, weather: entry.weather?.[0]?.description || '晴' };
      }
      dayMap[date].temps.push(entry.main.temp);
      dayMap[date].popTotal += entry.pop || 0;
      dayMap[date].count++;
    });

    const daily = Object.entries(dayMap).slice(0, 7).map(([date, info]) => ({
      date, week: '',
      dayweather: info.weather,
      nightweather: info.weather,
      daytemp: String(Math.round(Math.max(...info.temps))),
      nighttemp: String(Math.round(Math.min(...info.temps))),
      daywind: current.winddirection,
      nightwind: current.winddirection,
      daypower: current.windpower,
      nightpower: current.windpower,
      daypop: Math.round(info.popTotal / info.count * 100),
      nightpop: Math.round(info.popTotal / info.count * 100),
      uvIndex: '--',
      humidity: current.humidity,
    }));

    // 3小时间隔 → 填充到 24 个槽位
    const nowHour = new Date().getHours();
    const hourly = [];
    for (let i = 0; i < 24; i++) {
      const h = (nowHour + i) % 24;
      const idx = Math.floor(i / 3);
      const entry = fc.list?.[idx] || {};
      hourly.push({
        hour: h,
        temp: entry.main?.temp != null ? Math.round(entry.main.temp) : 20,
        weather: entry.weather?.[0]?.description || current.weather,
        pop: entry.pop != null ? Math.round(entry.pop * 100) : 0,
        isNow: i === 0,
      });
    }

    return fillGaps({ current, hourly, daily });
  }

  _degToDir(deg) {
    const dirs = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
    return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  }

  async searchByCoords(lat, lon) {
    const airData = await this._fetchAQI(lat, lon).catch(() => null);
    try {
      const url = `${this.BASE}/data/3.0/onecall?lat=${lat}&lon=${lon}&appid=${this.getApiKey()}&units=metric&lang=zh_cn`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        return this._parseOneCall(data, '当前位置', airData);
      }
    } catch (_) {}
    return this._fallbackFetch({ lat, lon }, '当前位置', airData);
  }
}

/* ---------- AccuWeather ---------- */
class AccuWeatherProvider {
  static id = 'accuweather';
  static name = 'AccuWeather';
  static keyParamName = 'apikey';
  static keyLabel = 'AccuWeather API Key';
  static keyHint = '在 <a href="https://developer.accuweather.com/" target="_blank" rel="noreferrer">developer.accuweather.com</a> 注册获取免费 API Key。';
  static keyLink = 'https://developer.accuweather.com/';
  static capabilities = { hourly: true, daily: 5, pop: true, uv: true, windSpeed: true };

  BASE = 'https://dataservice.accuweather.com';

  getApiKey() { return getProviderApiKey('accuweather'); }
  hasApiKey() { return !!this.getApiKey(); }

  async _searchCities(city) {
    const url = `${this.BASE}/locations/v1/cities/search?apikey=${this.getApiKey()}&q=${encodeURIComponent(city)}&language=zh`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data || !data.length) return null;
    return data[0];
  }

  async searchCity(city) {
    const loc = await this._searchCities(city);
    if (!loc) throw new Error(`未找到城市 "${city}"`);
    const locationKey = loc.Key;
    const cityName = loc.LocalizedName || city;

    const key = this.getApiKey();
    const [curRes, hourlyRes, dailyRes] = await Promise.all([
      fetch(`${this.BASE}/currentconditions/v1/${locationKey}?apikey=${key}&language=zh&details=true`),
      fetch(`${this.BASE}/forecasts/v1/hourly/12hour/${locationKey}?apikey=${key}&language=zh&details=true&metric=true`),
      fetch(`${this.BASE}/forecasts/v1/daily/5day/${locationKey}?apikey=${key}&language=zh&details=true&metric=true`),
    ]);

    const cur = await curRes.json();
    const hourly = await hourlyRes.json();
    const daily = await dailyRes.json();

    return this.parse(cur, hourly, daily, cityName);
  }

  parse(curData, hourlyData, dailyData, cityName) {
    const c = curData[0] || {};
    const nowHour = new Date().getHours();
    const wind = c.Wind || {};
    const windDir = wind.Direction?.Localized || '--';

    const current = {
      city: cityName, province: '',
      weather: c.WeatherText || '晴',
      temperature: c.Temperature?.Metric?.Value != null ? String(Math.round(c.Temperature.Metric.Value)) : '--',
      winddirection: windDir,
      windpower: wind.Speed?.Metric?.Value != null ? String(Math.round(wind.Speed.Metric.Value / 3)) : '--',
      windspeed: wind.Speed?.Metric?.Value != null ? String(wind.Speed.Metric.Value) : '--',
      humidity: c.RelativeHumidity != null ? String(c.RelativeHumidity) : '--',
      reporttime: c.LocalObservationDateTime || '',
      feelsLike: c.RealFeelTemperature?.Metric?.Value != null
        ? String(Math.round(c.RealFeelTemperature.Metric.Value))
        : (c.Temperature?.Metric?.Value != null ? String(Math.round(c.Temperature.Metric.Value)) : '--'),
      visibility: c.Visibility?.Metric?.Value != null ? String(c.Visibility.Metric.Value) : '--',
      uvIndex: c.UVIndex != null ? String(c.UVIndex) : '--',
    };

    const daily = (dailyData.DailyForecasts || []).slice(0, 7).map(d => {
      const uvObj = (d.AirAndPollen || []).find(p => p.Name === 'UVIndex');
      return {
        date: d.Date?.slice(0, 10) || '', week: '',
        dayweather: d.Day?.IconPhrase || '晴',
        nightweather: d.Night?.IconPhrase || '晴',
        daytemp: d.Temperature?.Maximum?.Value != null ? String(Math.round(d.Temperature.Maximum.Value)) : '--',
        nighttemp: d.Temperature?.Minimum?.Value != null ? String(Math.round(d.Temperature.Minimum.Value)) : '--',
        daywind: d.Day?.Wind?.Direction?.Localized || windDir,
        nightwind: d.Night?.Wind?.Direction?.Localized || windDir,
        daypower: d.Day?.Wind?.Speed?.Value != null ? String(Math.round(d.Day.Wind.Speed.Value / 3)) : '--',
        nightpower: d.Night?.Wind?.Speed?.Value != null ? String(Math.round(d.Night.Wind.Speed.Value / 3)) : '--',
        daypop: d.Day?.PrecipitationProbability || 0,
        nightpop: d.Night?.PrecipitationProbability || 0,
        uvIndex: uvObj?.Value != null ? String(uvObj.Value) : '--',
        humidity: '--',
      };
    });

    // AccuWeather 免费版给 12h 逐时，循环填充到 24h
    const hourly = [];
    for (let i = 0; i < 24; i++) {
      const h = (nowHour + i) % 24;
      const src = hourlyData[i] || hourlyData[i % 12] || {};
      hourly.push({
        hour: h,
        temp: src.Temperature?.Value != null ? Math.round(src.Temperature.Value) : 20,
        weather: src.IconPhrase || '晴',
        pop: src.PrecipitationProbability || 0,
        isNow: i === 0,
      });
    }

    return fillGaps({ current, hourly, daily });
  }

  async searchByCoords(lat, lon) {
    const url = `${this.BASE}/locations/v1/cities/geoposition/search?apikey=${this.getApiKey()}&q=${lat},${lon}&language=zh`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data || !data.Key) throw new Error('无法从坐标获取位置');
    const cityName = data.LocalizedName || '当前位置';
    return this.searchCity(cityName);
  }
}

// 注册所有 Provider
PROVIDER_REGISTRY['amap'] = AmapProvider;
PROVIDER_REGISTRY['qweather'] = QWeatherProvider;
PROVIDER_REGISTRY['seniverse'] = SeniverseProvider;
PROVIDER_REGISTRY['openweather'] = OpenWeatherProvider;
PROVIDER_REGISTRY['accuweather'] = AccuWeatherProvider;


/* ===========================
   简单的内存缓存
   =========================== */
const weatherCache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 分钟

function getCached(key) {
  const entry = weatherCache.get(key);
  if (entry && Date.now() - entry.time < CACHE_TTL) return entry.data;
  weatherCache.delete(key);
  return null;
}
function setCache(key, data) {
  weatherCache.set(key, { data, time: Date.now() });
}


/* ===========================
   Canvas 粒子系统
   =========================== */
class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.animId = null;
    this.type = 'none';
    this.flashTimer = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth * devicePixelRatio;
    this.canvas.height = window.innerHeight * devicePixelRatio;
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.ctx.scale(devicePixelRatio, devicePixelRatio);
  }

  start(type) {
    if (this.type === type) return;
    this.type = type;
    this.particles = [];
    this.flashTimer = 0;
    cancelAnimationFrame(this.animId);
    this.animId = requestAnimationFrame(t => this.tick(t));
  }

  stop() {
    cancelAnimationFrame(this.animId);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.particles = [];
    this.type = 'none';
  }

  tick(now) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.ctx.clearRect(0, 0, w, h);

    switch (this.type) {
      case 'rain':    this._rain(now, w, h);    break;
      case 'snow':    this._snow(now, w, h);    break;
      case 'sunny':   this._sunny(now, w, h);   break;
      case 'clouds':
      case 'overcast': this._clouds(now, w, h); break;
      case 'mist':    this._mist(now, w, h);    break;
      case 'storm':   this._storm(now, w, h);   break;
    }

    this.animId = requestAnimationFrame(t => this.tick(t));
  }

  _rain(now, w, h) {
    const target = Math.floor(w / 3);
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * w, y: Math.random() * -h,
        speed: 400 + Math.random() * 300, len: 12 + Math.random() * 8,
        opacity: 0.3 + Math.random() * 0.4, wind: 30 + Math.random() * 40,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.ctx.strokeStyle = 'rgba(174, 202, 240, 0.6)';
    this.ctx.lineWidth = 1.5;
    this.particles.forEach(p => {
      p.y += p.speed * (1/60);
      p.x += p.wind * (1/60);
      if (p.y > h + 20) { p.y = -p.len; p.x = Math.random() * w; }
      if (p.x > w + 20) p.x = -10;
      this.ctx.globalAlpha = p.opacity;
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, p.y);
      this.ctx.lineTo(p.x - 3, p.y - p.len);
      this.ctx.stroke();
    });
    this.ctx.globalAlpha = 1;
  }

  _snow(now, w, h) {
    const target = Math.floor(w / 2.5);
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * (w + 100) - 50, y: Math.random() * -h,
        r: 1.5 + Math.random() * 3, speed: 60 + Math.random() * 80,
        sway: Math.random() * 2 + 0.5, phase: Math.random() * Math.PI * 2,
        opacity: 0.5 + Math.random() * 0.5,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.y += p.speed * (1/60);
      p.x += Math.sin(now / 1000 * p.sway + p.phase) * 0.5;
      if (p.y > h + 10) { p.y = -5; p.x = Math.random() * w; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
      this.ctx.fill();
    });
  }

  _sunny(now, w, h) {
    const target = 40;
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * w * 0.6 + w * 0.2, y: h * 0.1 + Math.random() * h * 0.3,
        r: 2 + Math.random() * 4, speed: 15 + Math.random() * 25,
        phase: Math.random() * Math.PI * 2, opacity: 0.15 + Math.random() * 0.25,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.y -= p.speed * (1/60);
      p.x += Math.sin(now / 800 + p.phase) * 0.3;
      if (p.y < -20) { p.y = h * 0.4; p.x = Math.random() * w * 0.6 + w * 0.2; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 220, 100, ${p.opacity})`;
      this.ctx.fill();
    });
  }

  _clouds(now, w, h) {
    const target = 12;
    while (this.particles.length < target) {
      const r = 30 + Math.random() * 60;
      this.particles.push({
        x: Math.random() * (w + 200) - 100, y: Math.random() * h * 0.5,
        r, speed: 8 + Math.random() * 12, opacity: 0.06 + Math.random() * 0.08,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.x += p.speed * (1/60);
      if (p.x > w + p.r + 50) { p.x = -p.r - 50; p.y = Math.random() * h * 0.5; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(200, 215, 235, ${p.opacity})`;
      this.ctx.fill();
      this.ctx.beginPath();
      this.ctx.arc(p.x - p.r * 0.5, p.y + p.r * 0.15, p.r * 0.6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.beginPath();
      this.ctx.arc(p.x + p.r * 0.5, p.y + p.r * 0.1, p.r * 0.5, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  _mist(now, w, h) {
    const target = Math.floor(w / 2);
    while (this.particles.length < target) {
      const size = 4 + Math.random() * 12;
      this.particles.push({
        x: Math.random() * (w + 100) - 50, y: Math.random() * h,
        r: size / 2, speed: 5 + Math.random() * 15,
        opacity: 0.02 + Math.random() * 0.03,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.particles.forEach(p => {
      p.x += p.speed * (1/60);
      if (p.x > w + 20) { p.x = -20; p.y = Math.random() * h; }
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(200, 210, 220, ${p.opacity})`;
      this.ctx.fill();
    });
  }

  _storm(now, w, h) {
    const target = Math.floor(w / 2);
    while (this.particles.length < target) {
      this.particles.push({
        x: Math.random() * w, y: Math.random() * -h,
        speed: 500 + Math.random() * 400, len: 14 + Math.random() * 10,
        opacity: 0.4 + Math.random() * 0.5, wind: 50 + Math.random() * 50,
      });
    }
    while (this.particles.length > target) this.particles.pop();
    this.ctx.strokeStyle = 'rgba(180, 200, 240, 0.7)';
    this.ctx.lineWidth = 1.8;
    this.particles.forEach(p => {
      p.y += p.speed * (1/60);
      p.x += p.wind * (1/60);
      if (p.y > h + 20) { p.y = -p.len; p.x = Math.random() * w; }
      if (p.x > w + 20) p.x = -10;
      this.ctx.globalAlpha = p.opacity;
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, p.y);
      this.ctx.lineTo(p.x - 3, p.y - p.len);
      this.ctx.stroke();
    });
    this.ctx.globalAlpha = 1;
    this.flashTimer -= 1/60;
    if (this.flashTimer <= 0 && Math.random() < 0.003) this.flashTimer = 0.08 + Math.random() * 0.1;
    if (this.flashTimer > 0) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(this.flashTimer * 3, 0.3)})`;
      this.ctx.fillRect(0, 0, w, h);
    }
  }
}


/* ===========================
   天气应用主逻辑
   =========================== */
class WeatherApp {
  constructor() {
    this.canvas = document.getElementById('weather-canvas');
    this.particles = new ParticleSystem(this.canvas);

    this.loader = document.getElementById('loader');
    this.currentWeather = document.getElementById('current-weather');
    this.hourlySection = document.getElementById('hourly-section');
    this.dailySection = document.getElementById('daily-section');

    this.searchForm = document.getElementById('search-form');
    this.searchInput = document.getElementById('search-input');
    this.geoBtn = document.getElementById('geo-btn');
    this.settingsBtn = document.getElementById('settings-btn');
    this.settingsModal = document.getElementById('settings-modal');
    this.modalClose = document.getElementById('modal-close');
    this.providerSelect = document.getElementById('provider-select');
    this.apiKeyLabel = document.getElementById('api-key-label');
    this.apiKeyHint = document.getElementById('api-key-hint');
    this.apiKeyInput = document.getElementById('api-key-input');
    this.apiKeySave = document.getElementById('api-key-save');
    this.apiKeyStatus = document.getElementById('api-key-status');
    this.demoBadge = document.getElementById('demo-badge');
    this.dataSource = document.getElementById('data-source');
    this.toast = document.getElementById('toast');

    this.state = { currentTheme: '' };
    this.init();
  }

  init() {
    this.bindEvents();
    this.loadSavedKey();
    this.searchCity(DEFAULT_CITY);
  }

  bindEvents() {
    this.searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const city = this.searchInput.value.trim();
      if (city) this.searchCity(city);
    });

    this.geoBtn.addEventListener('click', () => this.getGeoLocation());

    document.getElementById('daily-list').addEventListener('click', (e) => {
      const item = e.target.closest('.daily-item');
      if (item) this._toggleDailyDetail(item.dataset.index);
    });

    this.settingsBtn.addEventListener('click', () => {
      this.settingsModal.classList.add('active');
      const currentId = getCurrentProviderId();
      this.providerSelect.value = currentId;
      this._updateProviderUI(currentId);
    });

    this.modalClose.addEventListener('click', () => this.settingsModal.classList.remove('active'));
    this.settingsModal.addEventListener('click', (e) => {
      if (e.target === this.settingsModal) this.settingsModal.classList.remove('active');
    });

    this.providerSelect.addEventListener('change', () => {
      const id = this.providerSelect.value;
      setCurrentProviderId(id);
      this._updateProviderUI(id);
    });

    this.apiKeySave.addEventListener('click', () => this.saveKey());
    this.apiKeyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.saveKey();
    });
  }

  _updateProviderUI(providerId) {
    const Klass = PROVIDER_REGISTRY[providerId];
    if (!Klass) return;
    this.apiKeyLabel.textContent = Klass.keyLabel;
    this.apiKeyHint.innerHTML = Klass.keyHint;
    this.apiKeyInput.placeholder = `输入 ${Klass.keyLabel}`;
    this.apiKeyInput.value = getProviderApiKey(providerId) || '';
    this.apiKeyStatus.textContent = '';
  }

  loadSavedKey() {
    const provider = getCurrentProvider();
    this.demoBadge.textContent = provider.hasApiKey() ? API_MODE_LABEL : DEMO_MODE_LABEL;
  }

  saveKey() {
    const providerId = this.providerSelect.value;
    const key = this.apiKeyInput.value.trim();
    setProviderApiKey(providerId, key);

    if (key) {
      this.apiKeyStatus.textContent = 'Key 已保存！';
      this.apiKeyStatus.style.color = '#69db7c';
      this.demoBadge.textContent = API_MODE_LABEL;
    } else {
      this.apiKeyStatus.textContent = '已清除 Key，将使用演示数据';
      this.apiKeyStatus.style.color = 'var(--text-secondary)';
      this.demoBadge.textContent = DEMO_MODE_LABEL;
    }

    setTimeout(() => this.settingsModal.classList.remove('active'), 600);
    this.searchCity(this._lastCity || DEFAULT_CITY);
  }

  showToast(msg, isError = false) {
    this.toast.textContent = msg;
    this.toast.className = 'toast' + (isError ? ' error' : '');
    this.toast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toast.classList.remove('show'), 3000);
  }

  async searchCity(city) {
    this._lastCity = city;
    this.currentWeather.classList.remove('active');
    this.hourlySection.classList.remove('active');
    this.dailySection.classList.remove('active');
    this.loader.classList.add('active');

    // 缓存 key
    const cacheKey = `weather_${getCurrentProviderId()}_${city}`;
    const cached = getCached(cacheKey);
    if (cached) {
      this.render(cached.data, cached.ProviderClass);
      return;
    }

    try {
      const provider = getCurrentProvider();
      let data = null;
      let ProviderClass = null;

      if (provider.hasApiKey()) {
        data = await provider.searchCity(city);
        ProviderClass = provider.constructor;
      }

      if (!data) {
        await delay(500);
        data = generateDemoData(city);
      }

      setCache(cacheKey, { data, ProviderClass });
      this.render(data, ProviderClass);
    } catch (err) {
      console.warn('API failed, using demo:', err);
      const data = generateDemoData(city);
      this.render(data, null);
      this.showToast(`${err.message}，已切换至演示数据`, true);
    }
  }

  async getGeoLocation() {
    if (!navigator.geolocation) {
      this.showToast('浏览器不支持地理定位', true);
      return;
    }
    this.geoBtn.style.opacity = '0.5';
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        this.geoBtn.style.opacity = '1';
        this.loader.classList.add('active');
        this.currentWeather.classList.remove('active');
        this.hourlySection.classList.remove('active');
        this.dailySection.classList.remove('active');

        const cacheKey = `weather_${getCurrentProviderId()}_${pos.coords.latitude},${pos.coords.longitude}`;
        const cached = getCached(cacheKey);
        if (cached) {
          this.render(cached.data, cached.ProviderClass);
          return;
        }

        try {
          const provider = getCurrentProvider();
          let data = null;
          let ProviderClass = null;

          if (provider.hasApiKey()) {
            data = await provider.searchByCoords(pos.coords.latitude, pos.coords.longitude);
            ProviderClass = provider.constructor;
          }

          if (!data) {
            await delay(500);
            data = generateDemoData('当前位置');
          }

          setCache(cacheKey, { data, ProviderClass });
          this.render(data, ProviderClass);
        } catch (err) {
          console.warn('Geo API failed, using demo:', err);
          const data = generateDemoData('当前位置');
          this.render(data, null);
          this.showToast(`${err.message}，已切换至演示数据`, true);
        }
      },
      () => {
        this.geoBtn.style.opacity = '1';
        this.showToast('获取位置失败', true);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  render(data, ProviderClass) {
    const { current, hourly, daily } = data;
    const matched = matchWeather(current.weather);

    const themeKey = matched.theme;
    this.setTheme(themeKey);
    this.particles.start(matched.anim);

    this.updateCurrent(current, matched);
    this.updateHourly(hourly);
    this.updateDaily(daily, current.aqi);

    // 今日最高/最低温
    if (daily && daily[0]) {
      this._text('cw-high', daily[0].daytemp || '--');
      this._text('cw-low', daily[0].nighttemp || '--');
    }

    this.loader.classList.remove('active');
    this.currentWeather.classList.add('active');
    this.hourlySection.classList.add('active');
    this.dailySection.classList.add('active');
    this.searchInput.value = '';

    // 页脚数据源显示
    if (ProviderClass) {
      this.dataSource.textContent = `数据来源: ${ProviderClass.name}`;
      this.demoBadge.textContent = API_MODE_LABEL;
    } else {
      this.dataSource.textContent = '数据来源: 演示数据';
      this.demoBadge.textContent = DEMO_MODE_LABEL;
    }
  }

  setTheme(theme) {
    if (this.state.currentTheme === theme) return;
    this.state.currentTheme = theme;
    document.body.className = 'theme-' + theme;
  }

  updateCurrent(current, matched) {
    this._text('cw-icon', matched.icon);
    this._text('cw-temp', `${current.temperature}°`);
    this._text('cw-condition', current.weather);
    this._text('cw-feels', current.feelsLike || '--');
    this._text('cw-city', current.city);
    this._text('cw-time', `更新于 ${formatTimeAmap(current.reporttime)}`);

    this._text('detail-humidity', `${current.humidity}%`);
    this._text('detail-winddir', current.winddirection || '--');
    this._text('detail-windpower', current.windpower ? `${current.windpower}级` : '--');
    this._text('detail-feels', current.feelsLike ? `${current.feelsLike}°` : '--');
    this._text('detail-visibility', current.visibility && current.visibility !== '--' ? `${current.visibility}km` : '--');
    this._text('detail-uv', current.uvIndex && current.uvIndex !== '--'
      ? `${current.uvIndex} ${getUVLevel(parseInt(current.uvIndex))}`
      : '--');
  }

  updateHourly(hourlyData) {
    const track = document.getElementById('hourly-track');
    track.innerHTML = hourlyData.map((item, i) => {
      const w = matchWeather(item.weather);
      return `
        <div class="hourly-item${item.isNow ? ' current' : ''}" style="animation-delay:${i * 0.03}s">
          <span class="hourly-time">${item.isNow ? '现在' : item.hour + ':00'}</span>
          <span class="hourly-icon">${w.icon}</span>
          <span class="hourly-temp">${item.temp}°</span>
          ${item.pop > 0 ? `<span class="hourly-pop">${item.pop}%</span>` : ''}
        </div>
      `;
    }).join('');
  }

  updateDaily(dailyData, aqi) {
    const list = document.getElementById('daily-list');

    // 生成 AQI 区域 HTML
    const aqiHtml = aqi ? `
      <div class="aqi-info">
        <div class="aqi-main">
          <span class="aqi-value">AQI ${aqi.aqi}</span>
          <span class="aqi-level-badge level-${this._aqiLevelClass(aqi.aqi)}">${aqi.level}</span>
        </div>
        <div class="aqi-details">
          <div class="aqi-item"><span class="aqi-label">PM2.5</span><span>${aqi.pm25}</span></div>
          <div class="aqi-item"><span class="aqi-label">PM10</span><span>${aqi.pm10}</span></div>
          <div class="aqi-item"><span class="aqi-label">NO₂</span><span>${aqi.no2}</span></div>
          <div class="aqi-item"><span class="aqi-label">SO₂</span><span>${aqi.so2}</span></div>
          <div class="aqi-item"><span class="aqi-label">CO</span><span>${aqi.co}</span></div>
          <div class="aqi-item"><span class="aqi-label">O₃</span><span>${aqi.o3}</span></div>
        </div>
      </div>
    ` : '<div class="aqi-info aqi-none">暂无空气质量数据</div>';

    list.innerHTML = dailyData.map((cast, i) => {
      const dayMatched = matchWeather(cast.dayweather);
      const day = formatDayAmap(cast.date);
      const high = cast.daytemp;
      const low = cast.nighttemp;
      const pop = Math.max(parseInt(cast.daypop) || 0, parseInt(cast.nightpop) || 0);
      const uv = cast.uvIndex && cast.uvIndex !== '--'
        ? `${cast.uvIndex} ${getUVLevel(parseInt(cast.uvIndex))}`
        : '';

      // 24h 降水概率折线图 (SVG) — 超大版，直接显示数值
      const detail = cast.hourlyDetail || [];
      const maxPop = Math.max(...detail.map(h => h.pop), 1);
      const svgW = 1200, svgH = 300;
      const padL = 18, padR = 8, padT = 22, padB = 30;
      const chartW = svgW - padL - padR;
      const chartH = svgH - padT - padB;
      const pts = detail.map((h, idx) => ({
        x: padL + (idx / Math.max(detail.length - 1, 1)) * chartW,
        y: padT + chartH - (h.pop / maxPop) * chartH,
        hour: h.hour,
        pop: h.pop,
        temp: h.temp
      }));
      const lineD = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const areaD = lineD + ` L${padL + chartW},${svgH - padB} L${padL},${svgH - padB} Z`;
      const gradId = `pop-grad-${i}`;
      // 水平参考线（25%, 50%, 75%）
      const yRefs = [25, 50, 75].map(pct => {
        const y = padT + chartH - (pct / 100) * chartH;
        return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + chartW}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.1)" stroke-width="1" stroke-dasharray="4,4"/>
          <text x="${padL - 4}" y="${y + 3}" class="pop-svg-label" text-anchor="end" font-size="10">${pct}%</text>`;
      }).join('');
      // 底部时间标签——每 3 小时
      const xLabels = pts.filter(p => p.hour % 3 === 0).map(p =>
        `<text x="${p.x.toFixed(1)}" y="${svgH - 4}" class="pop-svg-label" font-size="16">${p.hour}:00</text>`
      ).join('');
      // 数据点 + 降水概率数值直接显示
      const dots = pts.map(p =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" class="pop-dot">
          <title>${p.hour}:00 — ${p.pop}% (${p.temp}°C)</title>
        </circle>
        <text x="${p.x.toFixed(1)}" y="${p.y - 12}" class="pop-val-label" font-size="13" text-anchor="middle">${p.pop > 0 ? p.pop + '%' : ''}</text>`
      ).join('');

      return `
        <div class="daily-item" data-index="${i}" style="animation-delay:${i * 0.05}s">
          <span class="daily-day">${day}</span>
          <span class="daily-icon">
            ${dayMatched.icon}
            <span class="daily-desc">${cast.dayweather}</span>
          </span>
          <span class="daily-pop">${pop > 0 ? `<span class="pop-badge">${pop}%</span>` : ''}</span>
          <span class="daily-temps">
            <span class="high">${high}°</span>
            <span class="low">${low}°</span>
          </span>
          <span class="daily-extra">
            ${cast.daywind !== '--' ? `${cast.daywind} ${getWindPower(cast.daypower)}级` : ''}
            ${uv ? `<span class="uv-badge">UV ${uv}</span>` : ''}
          </span>
        </div>
        <div class="daily-detail" id="daily-detail-${i}">
          <div class="daily-detail-inner">
            <div class="detail-section">
              <h4 class="detail-section-title">降水概率（每小时）</h4>
              <div class="pop-chart">
                <svg viewBox="0 0 ${svgW} ${svgH}" class="pop-svg" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.35"/>
                      <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.04"/>
                    </linearGradient>
                  </defs>
                  ${yRefs}
                  <path d="${areaD}" fill="url(#${gradId})"/>
                  <path d="${lineD}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
                  ${dots}
                  ${xLabels}
                </svg>
              </div>
            </div>
            <div class="detail-section">
              <h4 class="detail-section-title">空气质量</h4>
              ${aqiHtml}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  _aqiLevelClass(aqi) {
    if (aqi <= 50) return 'good';
    if (aqi <= 100) return 'fair';
    if (aqi <= 150) return 'moderate';
    if (aqi <= 200) return 'poor';
    return 'very-poor';
  }

  _toggleDailyDetail(idx) {
    const detail = document.getElementById(`daily-detail-${idx}`);
    if (!detail) return;

    // 如果已展开则关闭
    if (detail.classList.contains('open')) {
      detail.classList.remove('open');
      document.querySelectorAll('.daily-item.active').forEach(el => el.classList.remove('active'));
      return;
    }

    // 关闭其他所有展开的面板
    document.querySelectorAll('.daily-detail.open').forEach(el => el.classList.remove('open'));
    document.querySelectorAll('.daily-item.active').forEach(el => el.classList.remove('active'));

    // 展开当前
    detail.classList.add('open');
    const item = document.querySelector(`.daily-item[data-index="${idx}"]`);
    if (item) item.classList.add('active');
  }

  _text(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
}


/* ===========================
   启动
   =========================== */
document.addEventListener('DOMContentLoaded', () => {
  // 兼容旧存储：迁移 amap_weather_key → weather_key_amap
  const oldKey = localStorage.getItem(AMAP_KEY_STORAGE);
  if (oldKey && !localStorage.getItem('weather_key_amap')) {
    localStorage.setItem('weather_key_amap', oldKey);
  }
  new WeatherApp();
});
