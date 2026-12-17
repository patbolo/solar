import 'package:flutter/material.dart';
import '../models/solar_panel_config.dart';
import '../services/config_storage_service.dart';
import '../widgets/app_menu.dart';
import 'add_config_screen.dart';
import 'app_routes.dart';

class SolarPanelsScreen extends StatefulWidget {
  const SolarPanelsScreen({super.key});

  @override
  State<SolarPanelsScreen> createState() => _SolarPanelsScreenState();
}

class _SolarPanelsScreenState extends State<SolarPanelsScreen> {
  final _service = ConfigStorageService();
  List<SolarPanelConfig> _configs = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadConfigs();
  }

  Future<void> _loadConfigs() async {
    final configs = await _service.loadAll();
    if (mounted) setState(() { _configs = configs; _loading = false; });
  }

  Future<void> _addConfig() async {
    final result = await Navigator.of(context).push<SolarPanelConfig>(
      MaterialPageRoute(builder: (_) => const AddConfigScreen()),
    );
    if (result != null) setState(() => _configs.add(result));
  }

  Future<void> _deleteConfig(SolarPanelConfig config) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Delete configuration'),
        content: Text('Delete "${config.name}"?'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancel')),
          TextButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Delete',
                  style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirmed == true) {
      await _service.delete(config.id);
      setState(() => _configs.removeWhere((c) => c.id == config.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Settings'),
        actions: [
          AppMenu(
            currentRoute: AppRoute.settings,
            onNavigate: (route) {
              switch (route) {
                case AppRoute.home:
                  Navigator.of(context).pushAndRemoveUntil(homeRoute(), (r) => false);
                case AppRoute.solarGeneration:
                  Navigator.of(context).pushAndRemoveUntil(solarGenerationRoute(), (r) => false);
                case AppRoute.settings:
                  break;
              }
            },
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _addConfig,
        icon: const Icon(Icons.add),
        label: const Text('Add configuration'),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _configs.isEmpty
              ? _emptyState()
              : _configList(),
    );
  }

  Widget _emptyState() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.solar_power,
              size: 72, color: Theme.of(context).colorScheme.primary.withValues(alpha: 0.4)),
          const SizedBox(height: 16),
          const Text('No solar panel configurations yet',
              style: TextStyle(fontSize: 16)),
          const SizedBox(height: 8),
          Text('Tap the button below to add your first one.',
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.55))),
        ],
      ),
    );
  }

  Widget _configList() {
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
      itemCount: _configs.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (_, i) => _ConfigCard(
        config: _configs[i],
        onDelete: () => _deleteConfig(_configs[i]),
      ),
    );
  }
}

class _ConfigCard extends StatelessWidget {
  final SolarPanelConfig config;
  final VoidCallback onDelete;

  const _ConfigCard({required this.config, required this.onDelete});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.solar_power, color: cs.primary),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(config.name,
                      style: Theme.of(context).textTheme.titleMedium),
                ),
                IconButton(
                  icon: const Icon(Icons.delete_outline),
                  color: cs.error,
                  tooltip: 'Delete',
                  onPressed: onDelete,
                ),
              ],
            ),
            const Divider(height: 20),
            _row('Location',
                '${config.latitude.toStringAsFixed(4)}°, ${config.longitude.toStringAsFixed(4)}°'),
            _row('Power', '${config.powerKw} kWp'),
            _row('Slope / Facing', '${config.slope}° / ${config.facing}°'),
            _row('Efficiency',
                '${(config.powerEfficiency * 100).toStringAsFixed(0)}%'),
            _row('Use mock', config.useMock ? 'Yes' : 'No'),
          ],
        ),
      ),
    );
  }

  Widget _row(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          SizedBox(
            width: 130,
            child: Text(label,
                style: const TextStyle(fontWeight: FontWeight.w500)),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }
}
