import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import '../models/solar_panel_config.dart';
import '../services/config_storage_service.dart';

class AddConfigScreen extends StatefulWidget {
  const AddConfigScreen({super.key});

  @override
  State<AddConfigScreen> createState() => _AddConfigScreenState();
}

class _AddConfigScreenState extends State<AddConfigScreen> {
  final _formKey = GlobalKey<FormState>();
  final _service = ConfigStorageService();

  final _nameCtrl = TextEditingController();
  final _latCtrl = TextEditingController();
  final _lonCtrl = TextEditingController();
  final _powerCtrl = TextEditingController();
  final _slopeCtrl = TextEditingController();
  final _facingCtrl = TextEditingController();
  final _efficiencyCtrl = TextEditingController(text: '1');

  bool _saving = false;
  bool _locating = false;
  bool _useMock = false;

  @override
  void initState() {
    super.initState();
    _promptForLocation();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _latCtrl.dispose();
    _lonCtrl.dispose();
    _powerCtrl.dispose();
    _slopeCtrl.dispose();
    _facingCtrl.dispose();
    _efficiencyCtrl.dispose();
    super.dispose();
  }

  Future<void> _promptForLocation() async {
    // Small delay so the screen is visible before the dialog appears
    await Future.delayed(const Duration(milliseconds: 300));
    if (!mounted) return;

    final use = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Use current location?'),
        content: const Text(
            'Would you like to use your current location to fill in the latitude and longitude?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('No'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Yes'),
          ),
        ],
      ),
    );

    if (use == true) await _fetchLocation();
  }

  Future<void> _fetchLocation() async {
    setState(() => _locating = true);

    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }

      if (permission == LocationPermission.deniedForever) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: const Text(
                  'Location permission is permanently denied. Enable it in Settings.'),
              action: SnackBarAction(
                label: 'Settings',
                onPressed: Geolocator.openAppSettings,
              ),
            ),
          );
        }
        return;
      }

      if (permission == LocationPermission.denied) return;

      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      );

      if (mounted) {
        _latCtrl.text = position.latitude.toStringAsFixed(6);
        _lonCtrl.text = position.longitude.toStringAsFixed(6);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not retrieve location.')),
        );
      }
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);

    final config = SolarPanelConfig(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      name: _nameCtrl.text.trim(),
      latitude: double.parse(_latCtrl.text),
      longitude: double.parse(_lonCtrl.text),
      powerKw: double.parse(_powerCtrl.text),
      slope: int.parse(_slopeCtrl.text),
      facing: double.parse(_facingCtrl.text),
      powerEfficiency: double.parse(_efficiencyCtrl.text),
      useMock: _useMock,
    );

    await _service.add(config);
    if (mounted) Navigator.of(context).pop(config);
  }

  String? _requiredFloat(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    if (double.tryParse(v) == null) return 'Enter a valid number';
    return null;
  }

  String? _requiredInt(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    if (int.tryParse(v) == null) return 'Enter a whole number';
    return null;
  }

  String? _validateEfficiency(String? v) {
    final base = _requiredFloat(v);
    if (base != null) return base;
    final val = double.parse(v!);
    if (val < 0 || val > 1) return 'Must be between 0 and 1';
    return null;
  }

  String? _validateLatitude(String? v) {
    final base = _requiredFloat(v);
    if (base != null) return base;
    final val = double.parse(v!);
    if (val < -90 || val > 90) return 'Latitude must be between -90 and 90';
    return null;
  }

  String? _validateLongitude(String? v) {
    final base = _requiredFloat(v);
    if (base != null) return base;
    final val = double.parse(v!);
    if (val < -180 || val > 180) return 'Longitude must be between -180 and 180';
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('New solar panel configuration'),
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            _field(
              controller: _nameCtrl,
              label: 'Name',
              hint: 'e.g. Rooftop array south',
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Required' : null,
            ),
            const SizedBox(height: 16),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: _field(
                    controller: _latCtrl,
                    label: 'Latitude',
                    hint: '47.558',
                    keyboardType: const TextInputType.numberWithOptions(
                        signed: true, decimal: true),
                    validator: _validateLatitude,
                    suffixIcon: _locating
                        ? const Padding(
                            padding: EdgeInsets.all(12),
                            child: SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            ),
                          )
                        : IconButton(
                            icon: const Icon(Icons.my_location, size: 20),
                            tooltip: 'Use current location',
                            onPressed: _fetchLocation,
                          ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: _field(
                    controller: _lonCtrl,
                    label: 'Longitude',
                    hint: '7.573',
                    keyboardType: const TextInputType.numberWithOptions(
                        signed: true, decimal: true),
                    validator: _validateLongitude,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _field(
              controller: _powerCtrl,
              label: 'Power (kWp)',
              hint: 'Rated peak power of your installation',
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              validator: _requiredFloat,
            ),
            const SizedBox(height: 16),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: _field(
                    controller: _slopeCtrl,
                    label: 'Slope (°)',
                    hint: '0–90',
                    keyboardType: TextInputType.number,
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                    validator: _requiredInt,
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: _field(
                    controller: _facingCtrl,
                    label: 'Facing (°)',
                    hint: '180 = south',
                    keyboardType:
                        const TextInputType.numberWithOptions(decimal: true),
                    validator: _requiredFloat,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _field(
              controller: _efficiencyCtrl,
              label: 'Power efficiency (0–1)',
              hint: '1.0 = 100%',
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              validator: _validateEfficiency,
            ),
            const SizedBox(height: 8),
            CheckboxListTile(
              value: _useMock,
              onChanged: (v) => setState(() => _useMock = v ?? false),
              title: const Text('Use mock'),
              subtitle: const Text(
                  'Return data from a local mock file instead of calling the API'),
              controlAffinity: ListTileControlAffinity.leading,
              contentPadding: EdgeInsets.zero,
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _saving ? null : _submit,
              child: _saving
                  ? const SizedBox(
                      height: 20,
                      width: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Save configuration'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _field({
    required TextEditingController controller,
    required String label,
    String? hint,
    TextInputType? keyboardType,
    List<TextInputFormatter>? inputFormatters,
    required String? Function(String?) validator,
    Widget? suffixIcon,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      inputFormatters: inputFormatters,
      validator: validator,
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        border: const OutlineInputBorder(),
        suffixIcon: suffixIcon,
      ),
    );
  }
}
