export interface MeteoBlueMetadata {
  name: string;
  latitude: number;
  longitude: number;
  height: number;
  timezone_abbreviation: string;
  utc_timeoffset: number;
  modelrun_utc: string;
  modelrun_updatetime_utc: string;
}

export interface MeteoBlueUnits {
  time: string;
  pvpower_instant: string;
  ghi_instant: string;
  dni_instant: string;
  dhi_instant: string;
  sunshine_duration: string;
  temperature_instant: string;
  iam_factor: string;
  wind_speed_10m: string;
}

export interface MeteoBlueDataXmin {
  /** ISO 8601 datetime strings, e.g. "2024-01-01 00:05" */
  time: string[];
  /** Instantaneous PV power output in kW */
  pvpower_instant: number[];
  /** Global horizontal irradiance in W/m² */
  ghi_instant: number[];
  /** Direct normal irradiance in W/m² */
  dni_instant: number[];
  /** Diffuse horizontal irradiance in W/m² */
  dhi_instant: number[];
  /** Sunshine duration in minutes within the interval */
  sunshine_duration: number[];
  /** Instantaneous module temperature in °C */
  temperature_instant: number[];
  /** Incidence angle modifier (dimensionless, 0–1) */
  iam_factor: number[];
  /** Wind speed at 10 m height in m/s */
  wind_speed_10m: number[];
}

export interface MeteoBlueResponse {
  metadata: MeteoBlueMetadata;
  units: MeteoBlueUnits;
  data_xmin: MeteoBlueDataXmin;
}

export interface SolarForecastParams {
  lat: number;
  lon: number;
  /** Rated peak power of the installation in kWp */
  kwp: number;
  /** Panel inclination angle in degrees (0 = horizontal, 90 = vertical) */
  slope: number;
  /** Panel azimuth in degrees (0 = north, 90 = east, 180 = south, 270 = west) */
  facing: number;
  /** System efficiency as a fraction between 0 and 1 */
  powerEfficiency: number;
  /** Tracker type: 0 = fixed, 1 = single-axis, 2 = dual-axis */
  tracker?: number;
  /** Elevation above sea level in metres */
  asl?: number;
  /** If true, return data from a local mock file instead of calling the API */
  useMock?: boolean;
}
