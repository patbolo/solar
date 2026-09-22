import 'dart:math';
import 'package:flutter/material.dart';

class SatellitePainter extends CustomPainter {
  const SatellitePainter();

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;

    _drawBackground(canvas, size);
    _drawStars(canvas, size);
    _drawEarthLimb(canvas, size);
    _drawSunRise(canvas, size);
    _drawSatellite(canvas, cx, cy - size.height * 0.08);
  }

  void _drawBackground(Canvas canvas, Size size) {
    final paint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          Color(0xFF000010),
          Color(0xFF0A0A2E),
          Color(0xFF0D1B4A),
        ],
      ).createShader(Rect.fromLTWH(0, 0, size.width, size.height));
    canvas.drawRect(Rect.fromLTWH(0, 0, size.width, size.height), paint);
  }

  void _drawStars(Canvas canvas, Size size) {
    final rand = Random(42);
    final paint = Paint();
    for (int i = 0; i < 120; i++) {
      final x = rand.nextDouble() * size.width;
      final y = rand.nextDouble() * size.height * 0.72;
      final r = rand.nextDouble() * 1.4 + 0.4;
      paint.color = Colors.white.withValues(alpha: rand.nextDouble() * 0.5 + 0.5);
      canvas.drawCircle(Offset(x, y), r, paint);
    }
  }

  void _drawEarthLimb(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final earthRadius = size.width * 0.9;
    final earthCy = size.height + earthRadius * 0.35;

    // Glow behind earth
    final glowPaint = Paint()
      ..shader = RadialGradient(
        center: Alignment.topCenter,
        radius: 0.6,
        colors: [
          const Color(0xFF1A6FBF).withValues(alpha: 0.4),
          const Color(0xFF0D3B6E).withValues(alpha: 0.15),
          Colors.transparent,
        ],
      ).createShader(Rect.fromCircle(
          center: Offset(cx, earthCy), radius: earthRadius * 1.05));
    canvas.drawCircle(Offset(cx, earthCy), earthRadius * 1.05, glowPaint);

    // Earth body
    final earthPaint = Paint()
      ..shader = RadialGradient(
        center: const Alignment(-0.3, -0.4),
        radius: 0.8,
        colors: const [
          Color(0xFF1E6CA8),
          Color(0xFF0D3F6E),
          Color(0xFF061C36),
        ],
      ).createShader(Rect.fromCircle(
          center: Offset(cx, earthCy), radius: earthRadius));
    canvas.drawCircle(Offset(cx, earthCy), earthRadius, earthPaint);

    // Atmospheric rim
    final atmPaint = Paint()
      ..color = const Color(0xFF4FC3F7).withValues(alpha: 0.35)
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 0.022
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8);
    canvas.drawCircle(Offset(cx, earthCy), earthRadius, atmPaint);
  }

  void _drawSunRise(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final sunCx = size.width * 0.82;
    final sunCy = size.height * 0.68;
    final sunRadius = size.width * 0.12;

    // Ray halo
    final rayPaint = Paint()
      ..color = const Color(0xFFFFF176).withValues(alpha: 0.18)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 18);
    canvas.drawCircle(Offset(sunCx, sunCy), sunRadius * 2.8, rayPaint);

    final glowPaint = Paint()
      ..color = const Color(0xFFFFB300).withValues(alpha: 0.28)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 28);
    canvas.drawCircle(Offset(sunCx, sunCy), sunRadius * 2.0, glowPaint);

    // Sun disk
    final sunPaint = Paint()
      ..shader = RadialGradient(
        colors: const [
          Color(0xFFFFF9C4),
          Color(0xFFFFE082),
          Color(0xFFFF8F00),
        ],
        stops: const [0.0, 0.5, 1.0],
      ).createShader(Rect.fromCircle(
          center: Offset(sunCx, sunCy), radius: sunRadius));
    canvas.drawCircle(Offset(sunCx, sunCy), sunRadius, sunPaint);

    // Horizon light streak
    final streakPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.centerRight,
        end: Alignment.centerLeft,
        colors: [
          const Color(0xFFFFCC02).withValues(alpha: 0.35),
          Colors.transparent,
        ],
      ).createShader(Rect.fromLTWH(
          cx, size.height * 0.58, size.width * 0.45, size.height * 0.12))
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 12);
    canvas.drawRect(
      Rect.fromLTWH(
          cx, size.height * 0.6, size.width * 0.42, size.height * 0.06),
      streakPaint,
    );
  }

  void _drawSatellite(Canvas canvas, double cx, double cy) {
    _drawSolarArray(canvas, cx - 130, cy, 110, 52, isLeft: true);
    _drawSolarArray(canvas, cx + 130, cy, 110, 52, isLeft: false);

    // Connection booms
    final boomPaint = Paint()
      ..color = const Color(0xFFB0BEC5)
      ..strokeWidth = 5
      ..style = PaintingStyle.stroke;
    canvas.drawLine(Offset(cx - 20, cy), Offset(cx - 75, cy), boomPaint);
    canvas.drawLine(Offset(cx + 20, cy), Offset(cx + 75, cy), boomPaint);

    // Satellite body
    final bodyRect = Rect.fromCenter(
        center: Offset(cx, cy), width: 48, height: 62);
    final bodyPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: const [
          Color(0xFFCFD8DC),
          Color(0xFF78909C),
          Color(0xFF455A64)
        ],
      ).createShader(bodyRect);
    final bodyRRect =
        RRect.fromRectAndRadius(bodyRect, const Radius.circular(6));
    canvas.drawRRect(bodyRRect, bodyPaint);

    // Body highlight
    canvas.drawRRect(
      bodyRRect,
      Paint()
        ..color = Colors.white.withValues(alpha: 0.18)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );

    // Antenna dish
    canvas.drawArc(
      Rect.fromCenter(
          center: Offset(cx + 6, cy - 28), width: 26, height: 16),
      pi,
      pi,
      false,
      Paint()
        ..color = const Color(0xFFECEFF1)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5,
    );
    canvas.drawLine(
      Offset(cx + 6, cy - 36),
      Offset(cx + 6, cy - 28),
      Paint()
        ..color = const Color(0xFFECEFF1)
        ..strokeWidth = 2,
    );

    // Thruster nozzle
    canvas.drawRect(
      Rect.fromCenter(center: Offset(cx, cy + 36), width: 14, height: 8),
      Paint()..color = const Color(0xFF546E7A),
    );
    // Thruster glow
    canvas.drawOval(
      Rect.fromCenter(center: Offset(cx, cy + 44), width: 10, height: 14),
      Paint()
        ..color = const Color(0xFF40C4FF).withValues(alpha: 0.5)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6),
    );
  }

  void _drawSolarArray(
      Canvas canvas, double cx, double cy, double w, double h,
      {required bool isLeft}) {
    final rect = Rect.fromCenter(center: Offset(cx, cy), width: w, height: h);

    // Panel background
    final rRect = RRect.fromRectAndRadius(rect, const Radius.circular(3));
    canvas.drawRRect(
      rRect,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: const [
            Color(0xFF1565C0),
            Color(0xFF0D47A1),
            Color(0xFF01579B)
          ],
        ).createShader(rect),
    );

    // Cell grid lines
    final gridPaint = Paint()
      ..color = const Color(0xFF42A5F5).withValues(alpha: 0.45)
      ..strokeWidth = 0.8;
    const cols = 6;
    const rows = 4;
    final left = cx - w / 2;
    final top = cy - h / 2;
    for (int c = 1; c < cols; c++) {
      canvas.drawLine(Offset(left + c * w / cols, top),
          Offset(left + c * w / cols, top + h), gridPaint);
    }
    for (int r = 1; r < rows; r++) {
      canvas.drawLine(Offset(left, top + r * h / rows),
          Offset(left + w, top + r * h / rows), gridPaint);
    }

    // Panel border
    canvas.drawRRect(
      rRect,
      Paint()
        ..color = const Color(0xFF90CAF9).withValues(alpha: 0.6)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );

    // Sunlight reflection glint
    canvas.drawRRect(
      rRect,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: [
            Colors.white.withValues(alpha: 0.22),
            Colors.transparent,
          ],
        ).createShader(rect),
    );
  }

  @override
  bool shouldRepaint(SatellitePainter oldDelegate) => false;
}
