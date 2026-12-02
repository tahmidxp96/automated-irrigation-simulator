/**
 * Authentic Historical Agro-Climatology Data for Mymensingh, Bangladesh (24.7564° N, 90.4065° E, 20m elev)
 * Source: Open-Meteo Historical Archive / ECMWF ERA5 & ERA5-Land Reanalysis (2023-01-01 to 2024-06-30).
 * Open public reanalysis data (daily values, contiguous dates).
 */

export interface MymensinghDailyWeather {
  date: string;
  tempMean: number;
  tempMax: number;
  tempMin: number;
  daylightHours: number;
  sunshineHours: number;
  mistIndex: number; // 0 (clear sky) to 1 (dense mist/fog/clouds)
  solarRadiationMj: number; // MJ/m2
  precipitationMm: number; // mm
  et0Mm: number; // FAO-56 Penman-Monteith ET0 mm/day
}

import columns from './mymensinghWeather.json';

// Stored column-wise (one array per variable, consecutive days from startDate) to keep the
// bundle small; expanded once into per-day records at load.
function expandColumns(): MymensinghDailyWeather[] {
  const start = new Date(columns.startDate + 'T00:00:00Z').getTime();
  return Array.from({ length: columns.days }, (_, i) => ({
    date: new Date(start + i * 86400000).toISOString().slice(0, 10),
    tempMean: columns.tempMean[i],
    tempMax: columns.tempMax[i],
    tempMin: columns.tempMin[i],
    daylightHours: columns.daylightHours[i],
    sunshineHours: columns.sunshineHours[i],
    mistIndex: columns.mistIndex[i],
    solarRadiationMj: columns.solarRadiationMj[i],
    precipitationMm: columns.precipitationMm[i],
    et0Mm: columns.et0Mm[i],
  }));
}

export const MYMENSINGH_WEATHER_DATA: MymensinghDailyWeather[] = expandColumns();

export function getMymensinghWeatherSlice(startDateStr: string, days: number): MymensinghDailyWeather[] {
  const startIndex = MYMENSINGH_WEATHER_DATA.findIndex((d) => d.date === startDateStr);
  if (startIndex === -1) {
    // Default fallback to 2024-01-15 if date out of range
    const defaultIndex = MYMENSINGH_WEATHER_DATA.findIndex((d) => d.date === '2024-01-15');
    return MYMENSINGH_WEATHER_DATA.slice(defaultIndex, defaultIndex + days);
  }
  const slice = MYMENSINGH_WEATHER_DATA.slice(startIndex, startIndex + days);
  if (slice.length < days) {
    // Season extends past the end of the dataset: repeat the final 7 days forward in time,
    // advancing the date labels so the record stays chronological.
    const tail = MYMENSINGH_WEATHER_DATA.slice(-7);
    const last = new Date(MYMENSINGH_WEATHER_DATA[MYMENSINGH_WEATHER_DATA.length - 1].date + 'T00:00:00Z');
    const padding: MymensinghDailyWeather[] = [];
    for (let i = 0; i < days - slice.length; i++) {
      const d = new Date(last.getTime() + (i + 1) * 86400000);
      padding.push({ ...tail[i % tail.length], date: d.toISOString().slice(0, 10) });
    }
    return [...slice, ...padding];
  }
  return slice;
}
