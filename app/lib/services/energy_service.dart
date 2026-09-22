import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/energy_history_response.dart';
import 'api_client.dart';

class EnergyService {
  Future<Map<String, EnergyHistoryResponse>> getEnergyToday() async {
    final uri = Uri.parse('$baseUrl/api/v1/energy/today');
    final response = await http.get(uri);

    if (response.statusCode != 200) {
      throw Exception('Energy request failed (${response.statusCode})');
    }

    final raw = jsonDecode(response.body) as Map<String, dynamic>;
    return raw.map(
      (siteId, data) => MapEntry(
        siteId,
        EnergyHistoryResponse.fromJson(data as Map<String, dynamic>),
      ),
    );
  }
}
