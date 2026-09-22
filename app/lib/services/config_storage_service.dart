import 'package:shared_preferences/shared_preferences.dart';
import '../models/solar_panel_config.dart';

class ConfigStorageService {
  static const _storageKey = 'solar_panel_configs';

  Future<List<SolarPanelConfig>> loadAll() async {
    final prefs = await SharedPreferences.getInstance();
    final jsonString = prefs.getString(_storageKey);
    if (jsonString == null || jsonString.isEmpty) return [];
    return SolarPanelConfig.listFromJson(jsonString);
  }

  Future<void> _saveAll(List<SolarPanelConfig> configs) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_storageKey, SolarPanelConfig.listToJson(configs));
  }

  Future<void> add(SolarPanelConfig config) async {
    final configs = await loadAll();
    configs.add(config);
    await _saveAll(configs);
  }

  Future<void> delete(String id) async {
    final configs = await loadAll();
    configs.removeWhere((c) => c.id == id);
    await _saveAll(configs);
  }
}
