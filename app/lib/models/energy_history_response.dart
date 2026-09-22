class EnergyHistoryEntry {
  final String timestamp;
  final double solarEnergyExported;
  final double generatorEnergyExported;
  final double gridEnergyImported;
  final double gridServicesEnergyImported;
  final double gridServicesEnergyExported;
  final double gridEnergyExportedFromSolar;
  final double gridEnergyExportedFromGenerator;
  final double gridEnergyExportedFromBattery;
  final double batteryEnergyExported;
  final double batteryEnergyImportedFromGrid;
  final double batteryEnergyImportedFromSolar;
  final double batteryEnergyImportedFromGenerator;
  final double consumerEnergyImportedFromGrid;
  final double consumerEnergyImportedFromSolar;
  final double consumerEnergyImportedFromBattery;
  final double consumerEnergyImportedFromGenerator;

  const EnergyHistoryEntry({
    required this.timestamp,
    required this.solarEnergyExported,
    required this.generatorEnergyExported,
    required this.gridEnergyImported,
    required this.gridServicesEnergyImported,
    required this.gridServicesEnergyExported,
    required this.gridEnergyExportedFromSolar,
    required this.gridEnergyExportedFromGenerator,
    required this.gridEnergyExportedFromBattery,
    required this.batteryEnergyExported,
    required this.batteryEnergyImportedFromGrid,
    required this.batteryEnergyImportedFromSolar,
    required this.batteryEnergyImportedFromGenerator,
    required this.consumerEnergyImportedFromGrid,
    required this.consumerEnergyImportedFromSolar,
    required this.consumerEnergyImportedFromBattery,
    required this.consumerEnergyImportedFromGenerator,
  });

  factory EnergyHistoryEntry.fromJson(Map<String, dynamic> j) {
    double n(String key) => (j[key] as num? ?? 0).toDouble();
    return EnergyHistoryEntry(
      timestamp: j['timestamp'] as String,
      solarEnergyExported: n('solar_energy_exported'),
      generatorEnergyExported: n('generator_energy_exported'),
      gridEnergyImported: n('grid_energy_imported'),
      gridServicesEnergyImported: n('grid_services_energy_imported'),
      gridServicesEnergyExported: n('grid_services_energy_exported'),
      gridEnergyExportedFromSolar: n('grid_energy_exported_from_solar'),
      gridEnergyExportedFromGenerator: n('grid_energy_exported_from_generator'),
      gridEnergyExportedFromBattery: n('grid_energy_exported_from_battery'),
      batteryEnergyExported: n('battery_energy_exported'),
      batteryEnergyImportedFromGrid: n('battery_energy_imported_from_grid'),
      batteryEnergyImportedFromSolar: n('battery_energy_imported_from_solar'),
      batteryEnergyImportedFromGenerator: n('battery_energy_imported_from_generator'),
      consumerEnergyImportedFromGrid: n('consumer_energy_imported_from_grid'),
      consumerEnergyImportedFromSolar: n('consumer_energy_imported_from_solar'),
      consumerEnergyImportedFromBattery: n('consumer_energy_imported_from_battery'),
      consumerEnergyImportedFromGenerator: n('consumer_energy_imported_from_generator'),
    );
  }
}

class EnergyHistoryResponse {
  final String serialNumber;
  final String period;
  final int timeZoneOffset;
  final List<EnergyHistoryEntry> timeSeries;

  const EnergyHistoryResponse({
    required this.serialNumber,
    required this.period,
    required this.timeZoneOffset,
    required this.timeSeries,
  });

  factory EnergyHistoryResponse.fromJson(Map<String, dynamic> json) {
    final r = json['response'] as Map<String, dynamic>;
    return EnergyHistoryResponse(
      serialNumber: r['serial_number'] as String? ?? '',
      period: r['period'] as String? ?? '',
      timeZoneOffset: (r['time_zone_offset'] as num? ?? 0).toInt(),
      timeSeries: (r['time_series'] as List<dynamic>? ?? [])
          .map((e) => EnergyHistoryEntry.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}
