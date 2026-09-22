class ForecastDataXmin {
  final List<String> time;
  final List<double> pvpowerInstant;

  const ForecastDataXmin({required this.time, required this.pvpowerInstant});

  factory ForecastDataXmin.fromJson(Map<String, dynamic> json) {
    return ForecastDataXmin(
      time: List<String>.from(json['time'] as List),
      pvpowerInstant: (json['pvpower_instant'] as List)
          .map((v) => (v as num).toDouble())
          .toList(),
    );
  }
}

class ForecastResponse {
  final ForecastDataXmin dataXmin;

  const ForecastResponse({required this.dataXmin});

  factory ForecastResponse.fromJson(Map<String, dynamic> json) {
    return ForecastResponse(
      dataXmin: ForecastDataXmin.fromJson(
          json['data_xmin'] as Map<String, dynamic>),
    );
  }
}
