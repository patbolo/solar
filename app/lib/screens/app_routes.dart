import 'package:flutter/material.dart';
import 'home_screen.dart';
import 'solar_generation_screen.dart';
import 'solar_panels_screen.dart';

MaterialPageRoute<void> homeRoute() =>
    MaterialPageRoute(builder: (_) => const HomeScreen());

MaterialPageRoute<void> solarGenerationRoute() =>
    MaterialPageRoute(builder: (_) => const SolarGenerationScreen());

MaterialPageRoute<void> settingsRoute() =>
    MaterialPageRoute(builder: (_) => const SolarPanelsScreen());
