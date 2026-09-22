import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import '../models/energy_history_response.dart';
import '../models/forecast_response.dart';
import '../services/energy_service.dart';

enum ForecastDay { today, tomorrow }

// Colour reserved for the measured power line — kept outside the palette so
// forecast lines never accidentally share it.
const _measuredLineColor = Color(0xFF66BB6A);

class ForecastChart extends StatefulWidget {
  final List<ForecastResponse> forecasts;
  final List<String> configNames;
  final ForecastDay selectedDay;
  final ValueChanged<ForecastDay> onDayChanged;

  const ForecastChart({
    super.key,
    required this.forecasts,
    required this.configNames,
    required this.selectedDay,
    required this.onDayChanged,
  });

  @override
  State<ForecastChart> createState() => _ForecastChartState();
}

class _ForecastChartState extends State<ForecastChart> {
  final _energyService = EnergyService();

  // Measured spots: x = index into the forecast times array, y = kW
  List<FlSpot> _measuredSpots = [];
  bool _measuredLoading = false;
  double? _actualKwh;

  @override
  void initState() {
    super.initState();
    _fetchMeasured();
  }

  @override
  void didUpdateWidget(ForecastChart old) {
    super.didUpdateWidget(old);
    if (old.selectedDay != widget.selectedDay ||
        old.forecasts != widget.forecasts) {
      _fetchMeasured();
    }
  }

  Future<void> _fetchMeasured() async {
    if (widget.forecasts.isEmpty) return;
    setState(() => _measuredLoading = true);
    try {
      final energyBySite = await _energyService.getEnergyToday();
      if (!mounted) return;
      final totalExported = energyBySite.values
          .expand((s) => s.timeSeries)
          .fold(0.0, (sum, e) => sum + e.solarEnergyExported);
      setState(() {
        _measuredSpots = _buildMeasuredSpots(energyBySite);
        _actualKwh = totalExported / 1000;
        _measuredLoading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _measuredLoading = false);
    }
  }

  /// Aggregates solarEnergyExported * 12 across all sites for each timestamp,
  /// then maps each timestamp to the nearest index in the forecast times axis.
  List<FlSpot> _buildMeasuredSpots(
      Map<String, EnergyHistoryResponse> energyBySite) {
    final times = _slice(widget.forecasts.first.dataXmin.time);
    if (times.isEmpty) return [];

    // Build a lookup: HH:mm → index in the forecast times array.
    final timeIndex = <String, int>{};
    for (var i = 0; i < times.length; i++) {
      final t = times[i];
      // Forecast timestamps are "YYYY-MM-DD HH:mm"
      final hhmm = t.length >= 16 ? t.substring(11, 16) : t;
      timeIndex[hhmm] = i;
    }

    // Sum solarEnergyExported across all sites, keyed by HH:mm.
    final sumByTime = <String, double>{};
    for (final site in energyBySite.values) {
      for (final entry in site.timeSeries) {
        // Energy timestamps may be ISO 8601 ("2024-01-15T08:00:00+12:00")
        // or "YYYY-MM-DD HH:mm" — extract HH:mm either way.
        final hhmm = _extractHHmm(entry.timestamp);
        sumByTime[hhmm] =
            (sumByTime[hhmm] ?? 0) + entry.solarEnergyExported * 12 / 1000;
      }
    }

    final spots = <FlSpot>[];
    for (final entry in sumByTime.entries) {
      final idx = timeIndex[entry.key];
      if (idx != null) {
        spots.add(FlSpot(idx.toDouble(), entry.value));
      }
    }
    spots.sort((a, b) => a.x.compareTo(b.x));
    return spots;
  }

  String _extractHHmm(String timestamp) {
    // ISO 8601: "2024-01-15T08:05:00+12:00" → "08:05"
    final tIdx = timestamp.indexOf('T');
    if (tIdx != -1 && timestamp.length >= tIdx + 6) {
      return timestamp.substring(tIdx + 1, tIdx + 6);
    }
    // "YYYY-MM-DD HH:mm" → "HH:mm"
    if (timestamp.length >= 16) return timestamp.substring(11, 16);
    return timestamp;
  }

  List<T> _slice<T>(List<T> list) {
    if (list.isEmpty) return list;
    final half = list.length ~/ 2;
    return widget.selectedDay == ForecastDay.today
        ? list.sublist(0, half)
        : list.sublist(half);
  }

  Color _lineColor(int index) => _palette[index % _palette.length];

  static const _palette = [
    Color(0xFFFF8F00),
    Color(0xFF1565C0),
    Color(0xFF2E7D32),
    Color(0xFFC62828),
    Color(0xFF6A1B9A),
    Color(0xFF00838F),
    Color(0xFFAD1457),
    Color(0xFF558B2F),
  ];

  @override
  Widget build(BuildContext context) {
    if (widget.forecasts.isEmpty) return const SizedBox.shrink();

    final times = _slice(widget.forecasts.first.dataXmin.time);

    final forecastBars = List.generate(widget.forecasts.length, (i) {
      final data = _slice(widget.forecasts[i].dataXmin.pvpowerInstant);
      return LineChartBarData(
        spots:
            List.generate(data.length, (j) => FlSpot(j.toDouble(), data[j])),
        isCurved: true,
        curveSmoothness: 0.3,
        color: _lineColor(i),
        barWidth: 2,
        dotData: const FlDotData(show: false),
        dashArray: [6, 4],
        belowBarData: BarAreaData(
          show: true,
          color: _lineColor(i).withValues(alpha: 0.08),
        ),
      );
    });

    final measuredBar = LineChartBarData(
      spots: _measuredSpots,
      isCurved: false,
      color: _measuredLineColor,
      barWidth: 2,
      dotData: const FlDotData(show: false),      
      belowBarData: BarAreaData(show: false),
    );

    final lineBars = [...forecastBars, measuredBar];

    final forecastMaxY = widget.forecasts
        .expand((f) => _slice(f.dataXmin.pvpowerInstant))
        .fold(0.0, (a, b) => a > b ? a : b);
    final measuredMaxY = _measuredSpots.isEmpty
        ? 0.0
        : _measuredSpots.map((s) => s.y).reduce((a, b) => a > b ? a : b);
    final maxY = forecastMaxY > measuredMaxY ? forecastMaxY : measuredMaxY;

    final totalPower = widget.forecasts
        .expand((f) => _slice(f.dataXmin.pvpowerInstant))
        .fold(0.0, (sum, v) => sum + v);
    final estimatedKwh = totalPower / 12;

    return Padding(
      padding: const EdgeInsets.fromLTRB(40, 16, 24, 40),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: _buildLegend()),
              DropdownButton<ForecastDay>(
                value: widget.selectedDay,
                underline: const SizedBox.shrink(),
                items: const [
                  DropdownMenuItem(
                      value: ForecastDay.today, child: Text('Today')),
                  DropdownMenuItem(
                      value: ForecastDay.tomorrow, child: Text('Tomorrow')),
                ],
                onChanged: (v) {
                  if (v != null) widget.onDayChanged(v);
                },
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            'Estimated Power Generation: ${estimatedKwh.toStringAsFixed(2)} kWh',
            style: const TextStyle(fontSize: 17, color: Colors.grey),
          ),
          const SizedBox(height: 4),
          Text(
            'Actual Power Generation: ${_actualKwh != null ? '${_actualKwh!.toStringAsFixed(2)} kWh' : '—'}',
            style: const TextStyle(fontSize: 17, color: Colors.grey),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: Stack(
              children: [
                LineChart(
                  LineChartData(
                    minY: 0,
                    maxY: maxY * 1.15,
                    lineBarsData: lineBars,
                    gridData: FlGridData(
                      show: true,
                      drawVerticalLine: false,
                      horizontalInterval: maxY > 0 ? maxY / 4 : 1,
                      getDrawingHorizontalLine: (_) => FlLine(
                        color: Colors.grey.withValues(alpha: 0.2),
                        strokeWidth: 1,
                      ),
                    ),
                    borderData: FlBorderData(
                      show: true,
                      border: Border(
                        bottom: BorderSide(
                            color: Colors.grey.withValues(alpha: 0.4),
                            width: 1),
                        left: BorderSide(
                            color: Colors.grey.withValues(alpha: 0.4),
                            width: 1),
                      ),
                    ),
                    titlesData: FlTitlesData(
                      topTitles: const AxisTitles(
                          sideTitles: SideTitles(showTitles: false)),
                      rightTitles: const AxisTitles(
                          sideTitles: SideTitles(showTitles: false)),
                      leftTitles: AxisTitles(
                        axisNameWidget: const Padding(
                          padding: EdgeInsets.only(bottom: 0),
                          child: Text('kW',
                              style: TextStyle(
                                  fontSize: 16, color: Colors.grey)),
                        ),
                        sideTitles: SideTitles(
                          showTitles: true,
                          reservedSize: 42,
                          interval: maxY > 0 ? maxY / 4 : 1,
                          getTitlesWidget: (v, _) => Text(
                            v.toStringAsFixed(1),
                            style: const TextStyle(
                                fontSize: 10, color: Colors.grey),
                          ),
                        ),
                      ),
                      bottomTitles: AxisTitles(
                        sideTitles: SideTitles(
                          showTitles: true,
                          reservedSize: 32,
                          interval: (times.length / 6).ceilToDouble(),
                          getTitlesWidget: (v, _) {
                            final idx = v.toInt();
                            if (idx < 0 || idx >= times.length) {
                              return const SizedBox.shrink();
                            }
                            final raw = times[idx];
                            final label = raw.length >= 16
                                ? raw.substring(11, 16)
                                : raw;
                            return Padding(
                              padding: const EdgeInsets.only(top: 6),
                              child: Text(label,
                                  style: const TextStyle(
                                      fontSize: 10, color: Colors.grey)),
                            );
                          },
                        ),
                      ),
                    ),
                    lineTouchData: LineTouchData(
                      touchTooltipData: LineTouchTooltipData(
                        getTooltipItems: (spots) => spots.map((s) {
                          final isMeasured =
                              s.barIndex == widget.forecasts.length;
                          if (isMeasured) {
                            return LineTooltipItem(
                              'Measured\n${s.y.toStringAsFixed(2)} kW',
                              const TextStyle(
                                  color: _measuredLineColor, fontSize: 12),
                            );
                          }
                          final idx = s.x.toInt();
                          final timeLabel = idx < times.length
                              ? times[idx].length >= 16
                                  ? times[idx].substring(11, 16)
                                  : times[idx]
                              : '';
                          return LineTooltipItem(
                            '$timeLabel\n${s.y.toStringAsFixed(2)} kW',
                            TextStyle(
                                color: _lineColor(s.barIndex), fontSize: 12),
                          );
                        }).toList(),
                      ),
                    ),
                  ),
                ),
                if (_measuredLoading)
                  const Positioned(
                    top: 8,
                    right: 8,
                    child: SizedBox(
                      width: 14,
                      height: 14,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLegend() {
    return Wrap(
      spacing: 16,
      runSpacing: 4,
      children: [
        ...List.generate(widget.configNames.length, (i) {
          return _legendItem(widget.configNames[i], _lineColor(i),
              dashed: true);
        }),
        _legendItem('Measured Power Generation', _measuredLineColor,
            dashed: false),
      ],
    );
  }

  Widget _legendItem(String label, Color color, {required bool dashed}) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        dashed
            ? Row(
                children: List.generate(
                  3,
                  (i) => Container(
                    width: 5,
                    height: 2,
                    margin: const EdgeInsets.symmetric(horizontal: 1),
                    color: color,
                  ),
                ),
              )
            : Container(
                width: 20,
                height: 3,
                decoration: BoxDecoration(
                  color: color,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 12)),
      ],
    );
  }
}
