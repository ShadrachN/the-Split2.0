// Meet-day weather.
//
// 1. Find the meet: "Greenville, SC" -> latitude/longitude (Open-Meteo Geocoding API).
// 2. Main source: NOAA's National Centers for Environmental Information (NCEI).
//    These are real readings from the nearest official weather station (usually an
//    airport), from the Global Historical Climatology Network daily dataset.
//    NOAA posts them a few days after the fact.
// 3. Backup: if NOAA has nothing for that day yet (or can't be reached), use an
//    Open-Meteo model estimate for the exact spot, and say so on the card.
//
// NOAA requests go through /noaa, which vercel.json (live site) and vite.config.js
// (npm run dev) forward to www.ncei.noaa.gov. That avoids browser cross-site blocks.

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const NOAA_URL = '/noaa/access/services/data/v1'
const MODEL_RECENT_URL = 'https://historical-forecast-api.open-meteo.com/v1/forecast'
const MODEL_ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'
const MODEL_RECENT_START = '2022-01-01'

const SEARCH_DEGREES = 0.35 // look for stations about 20 miles around the meet
const MPH_TO_MS = 0.44704

// fetch, but give up after a few seconds so the card never hangs
async function fetchWithTimeout(url, ms = 9000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

// ---------- Step 1: where was the meet? ----------

const STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas',
  KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts',
  MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', PR: 'Puerto Rico',
}

// "VA" or "virginia" -> "Virginia". Returns null if it isn't a US state.
function stateName(text) {
  const clean = text.trim()
  if (STATES[clean.toUpperCase()]) return STATES[clean.toUpperCase()]
  return Object.values(STATES).find((name) => name.toLowerCase() === clean.toLowerCase()) || null
}

async function searchPlaces(name, count) {
  const response = await fetchWithTimeout(
    `${GEOCODE_URL}?name=${encodeURIComponent(name)}&count=${count}&language=en`
  )
  if (!response.ok) throw new Error('We couldn’t look up that city just now. Try again in a moment.')
  const data = await response.json()
  return data.results || []
}

// "Gainesville, VA" -> the Gainesville in Virginia, never the one in Florida or Georgia.
async function findPlace(cityText) {
  const [town, region = ''] = cityText.split(',').map((part) => part.trim())
  const wantedState = region ? stateName(region) : null

  if (wantedState) {
    // Search for the town by itself and keep only the match in the state that was typed
    const matches = await searchPlaces(town, 20)
    const inState = matches.find((p) => p.country_code === 'US' && p.admin1 === wantedState)
    if (inState) return inState
    throw new Error(`We couldn’t find ${town} in ${wantedState}. Check the spelling or try a nearby larger town.`)
  }

  // No US state given (or a country, like "Toronto, Canada"): let the search use the qualifier
  const results = await searchPlaces(cityText.trim(), 1)
  if (results.length === 0) {
    throw new Error(`We couldn’t find "${cityText}". Check the spelling or add the state, like "Greenville, SC".`)
  }
  return results[0]
}

// ---------- Step 2: NOAA station readings ----------

// Distance between two points in miles
function milesBetween(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const a = Math.sin(toRad(lat2 - lat1) / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lon2 - lon1) / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(a))
}

// NOAA sends numbers as text, sometimes with spaces. Returns a number or null.
function readNumber(row, key) {
  const value = row[key] ?? row[key.toLowerCase()]
  if (value === undefined || value === null || String(value).trim() === '') return null
  const number = Number(String(value).trim())
  return Number.isFinite(number) ? number : null
}

function readText(row, key) {
  return String(row[key] ?? row[key.toLowerCase()] ?? '').trim()
}

// "GREENVILLE SPARTANBURG AIRPORT, SC US" -> "Greenville Spartanburg Airport, SC"
function tidyStationName(name) {
  const [placePart, regionPart] = name.split(',')
  const nicePlace = placePart.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  const region = (regionPart || '').trim().replace(/\s+US$/, '')
  return region ? `${nicePlace}, ${region}` : nicePlace
}

// Values outside these ranges mean the data was read wrong, so we don't show them
const looksRight = {
  temp: (f) => f !== null && f > -60 && f < 130,
  rain: (inches) => inches === null || (inches >= 0 && inches < 30),
  wind: (mph) => mph === null || (mph >= 0 && mph < 150),
}

async function getNoaaWeather(place, date) {
  const { latitude: lat, longitude: lon } = place
  const box = [lat + SEARCH_DEGREES, lon - SEARCH_DEGREES, lat - SEARCH_DEGREES, lon + SEARCH_DEGREES]
  const params = new URLSearchParams({
    dataset: 'daily-summaries',
    startDate: date,
    endDate: date,
    boundingBox: box.map((n) => n.toFixed(4)).join(','),
    dataTypes: 'TMAX,TMIN,PRCP,AWND,WSF2',
    units: 'standard', // °F, inches, mph
    format: 'json',
    includeStationName: 'true',
    includeStationLocation: '1',
  })

  const response = await fetchWithTimeout(`${NOAA_URL}?${params}`)
  if (!response.ok) return null
  const rows = await response.json()
  if (!Array.isArray(rows)) return null

  // Every station in the box that reported a high temperature for that exact day
  const stations = rows
    .filter((row) => readText(row, 'DATE').startsWith(date) && looksRight.temp(readNumber(row, 'TMAX')))
    .map((row) => {
      const sLat = readNumber(row, 'LATITUDE')
      const sLon = readNumber(row, 'LONGITUDE')
      return {
        row,
        miles: sLat !== null && sLon !== null ? milesBetween(lat, lon, sLat, sLon) : null,
      }
    })
    .sort((a, b) => (a.miles ?? 999) - (b.miles ?? 999))

  if (stations.length === 0) return null
  const nearest = stations[0]
  const row = nearest.row

  const low = readNumber(row, 'TMIN')
  const rain = readNumber(row, 'PRCP')

  // Small stations often have no wind gauge. Take wind from the nearest one that does
  // (usually the airport), and say which station it came from.
  const windStation = stations.find((s) => readNumber(s.row, 'AWND') !== null || readNumber(s.row, 'WSF2') !== null)
  const avgWind = windStation ? readNumber(windStation.row, 'AWND') : null
  const fastWind = windStation ? readNumber(windStation.row, 'WSF2') : null
  if (!looksRight.rain(rain) || !looksRight.wind(avgWind) || !looksRight.wind(fastWind)) return null

  const nameOf = (s) => tidyStationName(readText(s.row, 'NAME') || readText(s.row, 'STATION'))
  const milesOf = (s) => (s.miles === null ? null : Math.round(s.miles))

  return {
    source: 'noaa',
    stationName: nameOf(nearest),
    stationMiles: milesOf(nearest),
    windStationName: windStation && windStation !== nearest ? nameOf(windStation) : null,
    windStationMiles: windStation && windStation !== nearest ? milesOf(windStation) : null,
    highF: Math.round(readNumber(row, 'TMAX')),
    lowF: looksRight.temp(low) ? Math.round(low) : null,
    rainIn: rain === null ? null : rain.toFixed(2),
    avgWindMs: avgWind === null ? null : (avgWind * MPH_TO_MS).toFixed(1),
    fastWindMs: fastWind === null ? null : (fastWind * MPH_TO_MS).toFixed(1),
  }
}

// ---------- Step 3 (backup): Open-Meteo model estimate ----------

async function getModelWeather(place, date) {
  // High-resolution archive from 2022 on, long-term archive for older meets
  const sources = date >= MODEL_RECENT_START ? [MODEL_RECENT_URL, MODEL_ARCHIVE_URL] : [MODEL_ARCHIVE_URL]
  for (const url of sources) {
    const params = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      start_date: date,
      end_date: date,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',
      temperature_unit: 'fahrenheit',
      wind_speed_unit: 'ms',
      precipitation_unit: 'inch',
      timezone: 'auto', // the meet's local day, not UTC
    })
    const response = await fetchWithTimeout(`${url}?${params}`)
    if (!response.ok) continue
    const daily = (await response.json()).daily
    if (!daily || !daily.time || daily.time[0] !== date || daily.temperature_2m_max[0] == null) continue

    return {
      source: 'model',
      highF: Math.round(daily.temperature_2m_max[0]),
      lowF: daily.temperature_2m_min[0] == null ? null : Math.round(daily.temperature_2m_min[0]),
      rainIn: Number(daily.precipitation_sum[0] ?? 0).toFixed(2),
      avgWindMs: null,
      fastWindMs: daily.wind_speed_10m_max[0] == null ? null : Number(daily.wind_speed_10m_max[0]).toFixed(1),
    }
  }
  return null
}

// ---------- What the card calls ----------

export async function getMeetWeather(cityText, date) {
  const place = await findPlace(cityText)
  const where = [place.name, place.admin1, place.country_code === 'US' ? null : place.country]
    .filter(Boolean)
    .join(', ')

  // NOAA first. Any problem there (not posted yet, outside the US, unreachable) -> backup.
  let weather = null
  try {
    weather = await getNoaaWeather(place, date)
  } catch {
    weather = null
  }
  if (!weather) weather = await getModelWeather(place, date)
  if (!weather) throw new Error('We couldn’t find weather for that day yet. Try again in a few days.')

  return { place: where, ...weather }
}
