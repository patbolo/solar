import 'package:flutter/material.dart';
import '../main.dart' show routeObserver;
import '../models/forecast_response.dart';
import '../models/solar_panel_config.dart';
import '../services/config_storage_service.dart';
import '../services/forecast_service.dart';
import '../widgets/app_menu.dart';
import '../widgets/forecast_chart.dart';
import 'app_routes.dart';
import 'solar_panels_screen.dart';

class SolarGenerationScreen extends StatefulWidget {
  const SolarGenerationScreen({super.key});

  @override
  State<SolarGenerationScreen> createState() => _SolarGenerationScreenState();
}

class _SolarGenerationScreenState extends State<SolarGenerationScreen>
    with RouteAware {
  final _configService = ConfigStorageService();
  final _forecastService = ForecastService();

  List<SolarPanelConfig> _configs = [];
  List<ForecastResponse> _forecasts = [];
  bool _loading = true;
  String? _error;
  ForecastDay _selectedDay = ForecastDay.today;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    routeObserver.subscribe(this, ModalRoute.of(context)!);
  }

  @override
  void dispose() {
    routeObserver.unsubscribe(this);
    super.dispose();
  }

  @override
  void didPopNext() => _load();

  Future<void> _load() async {
    final configs = await _configService.loadAll();

    if (!mounted) return;

    if (configs.isEmpty) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const SolarPanelsScreen()),
      );
      return;
    }

    setState(() {
      _configs = configs;
      _loading = true;
      _error = null;
    });

    try {
      final forecasts = await _forecastService.fetchAll(configs);
      if (mounted) {
        setState(() {
          _forecasts = forecasts;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Solar generation'),
        actions: [
          AppMenu(
            currentRoute: AppRoute.solarGeneration,
            onNavigate: (route) {
              switch (route) {
                case AppRoute.home:
                  Navigator.of(context).pushAndRemoveUntil(homeRoute(), (r) => false);
                case AppRoute.settings:
                  Navigator.of(context).push(settingsRoute());
                case AppRoute.solarGeneration:
                  break;
              }
            },
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.cloud_off, size: 56, color: Colors.grey),
              const SizedBox(height: 16),
              const Text('Failed to load forecasts',
                  style: TextStyle(fontSize: 16)),
              const SizedBox(height: 8),
              Text(_error!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: Colors.grey, fontSize: 12)),
              const SizedBox(height: 20),
              FilledButton.icon(
                onPressed: _load,
                icon: const Icon(Icons.refresh),
                label: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }
    return ForecastChart(
      forecasts: _forecasts,
      configNames: _configs.map((c) => c.name).toList(),
      selectedDay: _selectedDay,
      onDayChanged: (day) {
        setState(() => _selectedDay = day);
        _load();
      },
    );
  }
}
