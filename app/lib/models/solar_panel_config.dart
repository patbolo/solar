import 'dart:convert';

class SolarPanelConfig {
  final String id;
  final String name;
  final double latitude;
  final double longitude;
  final double powerKw;
  final int slope;
  final double facing;
  final double powerEfficiency;
  final bool useMock;

  SolarPanelConfig({
    required this.id,
    required this.name,
    required this.latitude,
    required this.longitude,
    required this.powerKw,
    required this.slope,
    required this.facing,
    required this.powerEfficiency,
    this.useMock = false,
  });

  factory SolarPanelConfig.fromJson(Map<String, dynamic> json) {
    return SolarPanelConfig(
      id: json['id'] as String,
      name: json['name'] as String,
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      powerKw: (json['powerKw'] as num).toDouble(),
      slope: (json['slope'] as num).toInt(),
      facing: (json['facing'] as num).toDouble(),
      powerEfficiency: (json['powerEfficiency'] as num).toDouble(),
      useMock: json['useMock'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'latitude': latitude,
        'longitude': longitude,
        'powerKw': powerKw,
        'slope': slope,
        'facing': facing,
        'powerEfficiency': powerEfficiency,
        'useMock': useMock,
      };

  static List<SolarPanelConfig> listFromJson(String jsonString) {
    final list = jsonDecode(jsonString) as List<dynamic>;
    return list
        .map((e) => SolarPanelConfig.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  static String listToJson(List<SolarPanelConfig> configs) {
    return jsonEncode(configs.map((c) => c.toJson()).toList());
  }
}
