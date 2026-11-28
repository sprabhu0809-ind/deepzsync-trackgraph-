// Live weather: OpenWeather when VITE_WEATHER_API_KEY is set, otherwise keyless Open-Meteo.
/** @typedef {{tempC:number,humidity:number,wind:number,rainProb:number,condition:string,source:string}} Weather */

/** @param {number} code */
function meteoCondition(code) {
  if (code === 0) return "Clear";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  return "Thunderstorm";
}

/** @param {number} lat @param {number} lng @returns {Promise<Weather>} */
export async function getWeather(lat, lng) {
  const key = import.meta.env.VITE_WEATHER_API_KEY;
  if (key) {
    const r = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&units=metric&appid=${key}`,
    );
    if (r.ok) {
      const d = await r.json();
      return {
        tempC: Math.round(d.main.temp),
        humidity: d.main.humidity,
        wind: Math.round((d.wind?.speed ?? 0) * 3.6),
        rainProb: d.rain ? 80 : d.clouds?.all > 70 ? 40 : 5,
        condition: d.weather?.[0]?.main ?? "Clear",
        source: "OpenWeather",
      };
    }
  }
  const r = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&hourly=precipitation_probability&forecast_hours=1`,
  );
  if (!r.ok) throw new Error("Weather unavailable");
  const d = await r.json();
  return {
    tempC: Math.round(d.current.temperature_2m),
    humidity: d.current.relative_humidity_2m,
    wind: Math.round(d.current.wind_speed_10m),
    rainProb: d.hourly?.precipitation_probability?.[0] ?? 0,
    condition: meteoCondition(d.current.weather_code),
    source: "Open-Meteo",
  };
}

/** Rule: a shift is logged when temp moves ≥3°C, humidity ≥15 points, or rain starts.
 * @param {{tempC:number,humidity:number,condition:string}} prev @param {{tempC:number,humidity:number,condition:string}} next */
export function isWeatherShift(prev, next) {
  const wet = (/** @type {string} */ c) => /rain|shower|thunder|drizzle/i.test(c);
  return (
    Math.abs(next.tempC - prev.tempC) >= 3 ||
    Math.abs(next.humidity - prev.humidity) >= 15 ||
    (!wet(prev.condition) && wet(next.condition))
  );
}
