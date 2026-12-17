// ── Types for getEnergyToday() endpoint ───────────────────────────────────────

/**
 * Prediction estimation fields from prediction service.
 */
export interface TPredictionEstimation {
  homeUsage: number;
  solarToHome: number;
  solarToBattery: number;
  gridToHome: number;
  gridToBattery: number;
  batteryToHome: number;
  batteryChargeUnbounded?: number;
  batteryCharge: number;
  batteryPercentage: number;
  solarProduction: number;
}

/**
 * Prediction object with timestamp and estimation.
 */
export interface TPrediction {
  siteId: string;
  history: any[]; // TeslaEnergyHistoryResponse[] from service
  prediction: {
    timestamp: {
      iso: string;
      hours: number;
      minutes: number;
    };
    estimation: TPredictionEstimation;
  }[];
}

/**
 * MeteoBlue solar data value (single pvpower_instant value).
 */
export interface TMeteoBlueSolar {
  meteoblue: number; // Scaled pvpower_instant value from meteoBlue API
}

/**
 * Actuals time series entry from Tesla API.
 */
export interface TActuals {
  timestamp: string;
  solar_energy_exported: number;
  generator_energy_exported: number;
  grid_energy_imported: number;
  grid_services_energy_imported: number;
  grid_services_energy_exported: number;
  grid_energy_exported_from_solar: number;
  grid_energy_exported_from_generator: number;
  grid_energy_exported_from_battery: number;
  battery_energy_exported: number;
  battery_energy_imported_from_grid: number;
  battery_energy_imported_from_solar: number;
  battery_energy_imported_from_generator: number;
  consumer_energy_imported_from_grid: number;
  consumer_energy_imported_from_solar: number;
  consumer_energy_imported_from_battery: number;
  consumer_energy_imported_from_generator: number;
  total_home_usage: number;
  total_battery_discharge: number;
}

/**
 * Timeslot value structure - represents a single 5-minute interval.
 */
export interface ITimeslot {
  timestamp: string; // ISO timestamp string (key in record)
  hours: number;
  minutes: number;
  prediction: TPredictionEstimation;
  actuals: TActuals;
}

/**
 * Return type for getEnergyToday() endpoint.
 * Record keyed by ISO timestamp string (precision: second).
 */
export interface IGetEnergyTodayResponse {
  [key: string]: ITimeslot;
}
