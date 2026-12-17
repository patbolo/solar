import 'package:flutter/material.dart';

enum AppRoute { home, solarGeneration, settings }

/// Hamburger popup menu to be placed in the AppBar actions of every screen.
/// [currentRoute] highlights the active item.
/// [onNavigate] is called with the selected route when the user taps an item.
class AppMenu extends StatelessWidget {
  final AppRoute currentRoute;
  final void Function(AppRoute) onNavigate;

  const AppMenu({
    super.key,
    required this.currentRoute,
    required this.onNavigate,
  });

  @override
  Widget build(BuildContext context) {
    return PopupMenuButton<AppRoute>(
      icon: const Icon(Icons.menu),
      tooltip: 'Menu',
      onSelected: onNavigate,
      itemBuilder: (_) => [
        _item(AppRoute.home, Icons.home_outlined, 'Home'),
        _item(AppRoute.solarGeneration, Icons.show_chart, 'Solar generation'),
        _item(AppRoute.settings, Icons.solar_power_outlined, 'Settings'),
      ],
    );
  }

  PopupMenuItem<AppRoute> _item(AppRoute route, IconData icon, String label) {
    final active = currentRoute == route;
    return PopupMenuItem(
      value: route,
      enabled: !active,
      child: ListTile(
        leading: Icon(icon),
        title: Text(label,
            style: TextStyle(fontWeight: active ? FontWeight.bold : FontWeight.normal)),
        contentPadding: EdgeInsets.zero,
        selected: active,
      ),
    );
  }
}
