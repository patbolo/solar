import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/forecast_response.dart';
import '../models/solar_panel_config.dart';
import 'api_client.dart';

class ForecastService {
  Future<List<ForecastResponse>> fetchAll(
      List<SolarPanelConfig> configs) async {
    final futures = configs.map(_fetchOne);
    return Future.wait(futures);
  }

  Future<ForecastResponse> _fetchOne(SolarPanelConfig config) async {
    final uri = Uri.parse('$baseUrl/api/v1/forecast').replace(
      queryParameters: {
        'lat': config.latitude.toString(),
        'lon': config.longitude.toString(),
        'kwp': config.powerKw.toString(),
        'slope': config.slope.toString(),
        'facing': config.facing.toString(),
        'powerEfficiency': config.powerEfficiency.toString(),
        'useMock': config.useMock.toString(),
      },
    );

    final response = await http.get(uri);

    if (response.statusCode != 200) {
      throw Exception(
          'Forecast request failed (${response.statusCode}) for ${config.name}');
    }

    return ForecastResponse.fromJson(
        jsonDecode(response.body) as Map<String, dynamic>);
  }
}
