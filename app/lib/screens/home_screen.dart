import 'package:flutter/material.dart';
import '../widgets/app_menu.dart';
import 'app_routes.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Home'),
        actions: [
          AppMenu(
            currentRoute: AppRoute.home,
            onNavigate: (route) {
              switch (route) {
                case AppRoute.solarGeneration:
                  Navigator.of(context).push(solarGenerationRoute());
                case AppRoute.settings:
                  Navigator.of(context).push(settingsRoute());
                case AppRoute.home:
                  break;
              }
            },
          ),
        ],
      ),
      body: const SizedBox.shrink(),
    );
  }
}
