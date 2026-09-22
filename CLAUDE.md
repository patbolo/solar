# Solar — Technical Overview

A full-stack solar energy monitoring application. Users configure solar panel installations on their mobile device; the backend fetches 5-minute production forecasts from the MeteoBlue PV Pro API and serves them via a REST endpoint.

---

## Repository layout

```
solar/
├── api/        NestJS backend (TypeScript)
└── app/        Flutter mobile frontend (Dart)
```

---

## api — NestJS backend

### Stack

- **NestJS 11** / Node.js (TypeScript 5.7+)
- **@nestjs/config** — environment variable management (`ConfigModule.forRoot({ isGlobal: true })`)
- **@nestjs/axios** + **axios** — HTTP client for calling the MeteoBlue API
- **Jest** — unit and e2e tests

### Running

```bash
npm run start:dev   # watch mode
npm run build       # compile to dist/
npm run test        # unit tests
npm run test:e2e    # end-to-end tests
```

### Environment variables

Create `api/.env` (already git-ignored):

| Variable | Required | Description |
|---|---|---|
| `METEO_BLUE_API_KEY` | Yes | MeteoBlue account API key |
| `PORT` | No | HTTP port (default: 3000) |

### Module structure

```
src/
├── app.module.ts             Root module — imports ConfigModule + MeteoBlueModule
├── app.controller.ts         GET / → "Hello World!" health check
├── app.service.ts            AppService stub
└── meteoblue/
    ├── meteoblue.module.ts   Feature module (imports HttpModule, exports MeteoBlueService)
    ├── meteoblue.controller.ts
    ├── meteoblue.service.ts
    └── meteoblue.types.ts    TypeScript interfaces for all API contracts
```

### REST API

#### `GET /api/v1/forecast`

Proxies the [MeteoBlue pvpro-5min](https://my.meteoblue.com/v2/packages/pvpro-5min) endpoint.

**Query parameters:**

| Param | Type | Required | Description |
|---|---|---|---|
| `lat` | float | Yes | Latitude |
| `lon` | float | Yes | Longitude |
| `kwp` | float | Yes | Rated peak power (kWp) |
| `slope` | float | Yes | Panel inclination 0–90° |
| `facing` | float | Yes | Panel azimuth 0–360° (180 = south) |
| `powerEfficiency` | float | Yes | System efficiency 0–1 |
| `tracker` | int | No | 0 = fixed (default), 1 = single-axis, 2 = dual-axis |
| `asl` | float | No | Elevation above sea level (m) |

**Response shape** (from `MeteoBlueResponse`):

```ts
{
  metadata: { name, latitude, longitude, height, timezone_abbreviation, utc_timeoffset,
              modelrun_utc, modelrun_updatetime_utc },
  units:    { time, power, irradiance_direct, irradiance_diffuse, sunshine_duration,
              temperature_instant, iam_factor, wind_speed_10m },
  data_5min: {
    time:               string[]   // "YYYY-MM-DD hh:mm"
    power:              number[]   // kW — averaged over the preceding 5-min period
    irradiance_direct:  number[]   // W/m²
    irradiance_diffuse: number[]   // W/m²
    sunshine_duration:  number[]   // minutes within interval
    temperature_instant:number[]   // °C
    iam_factor:         number[]   // 0–1 (dimensionless)
    wind_speed_10m:     number[]   // m/s
  }
}
```

**Key implementation detail:** `MeteoBlueService` translates camelCase input (`powerEfficiency`) to the snake_case the external API expects (`power_efficiency`). It also sets `tracker` to `0` when omitted.

---

## app — Flutter frontend

### Stack

- **Flutter / Dart 3.10.7+** (Material 3)
- **shared_preferences** — persists solar panel configurations locally (JSON in device KV store)

### Running

```bash
flutter pub get
flutter run
```

### Source layout

```
lib/
├── main.dart                         SolarApp entry; seeds theme with amber (0xFFFF8F00)
├── models/
│   └── solar_panel_config.dart       SolarPanelConfig model + JSON serialization helpers
├── services/
│   └── config_storage_service.dart   SharedPreferences CRUD (loadAll / add / delete)
├── painters/
│   └── satellite_painter.dart        CustomPainter for the splash screen illustration
└── screens/
    ├── splash_screen.dart            Fade-in splash (3 s) → routes based on stored configs
    ├── home_screen.dart              Thin wrapper → SolarPanelsScreen
    ├── solar_panels_screen.dart      Config list with cards, empty state, delete confirm
    └── add_config_screen.dart        Form to create a new SolarPanelConfig
```

### Data model — `SolarPanelConfig`

| Field | Dart type | Notes |
|---|---|---|
| `id` | String | Millisecond timestamp at creation |
| `name` | String | User-supplied label |
| `latitude` | double | −90 to 90 |
| `longitude` | double | −180 to 180 |
| `powerKw` | double | kWp rated |
| `slope` | int | Degrees 0–90 |
| `facing` | double | Degrees 0–360 |
| `powerEfficiency` | double | 0–1, defaults to 1 |

All configs are serialised as a JSON array and stored under the `solar_panel_configs` key in `SharedPreferences`.

### Navigation flow

```
SplashScreen (3 s)
    ├── no configs → SolarPanelsScreen (empty state, prompt to add)
    └── configs exist → HomeScreen → SolarPanelsScreen (list)
                                          └── FAB → AddConfigScreen
```

State management is purely local `setState()`; there is no external state library.

### Splash screen painter

`SatellitePainter` is a stateless `CustomPainter` (seeded `Random(42)`) that renders:
- Deep-space gradient background with 120 stars
- Earth limb with atmospheric glow at the bottom of the canvas
- Sun rising from the right, behind Earth, with halo and horizon streak
- Satellite: two blue solar-panel arrays (6×4 cell grid), metal body, antenna dish, thruster glow

---

## How the two parts connect

The Flutter app's `SolarPanelConfig` fields map directly to the backend's `SolarForecastParams`:

| App field | API query param |
|---|---|
| `latitude` | `lat` |
| `longitude` | `lon` |
| `powerKw` | `kwp` |
| `slope` | `slope` |
| `facing` | `facing` |
| `powerEfficiency` | `powerEfficiency` |

**Current status:** The API is fully implemented and independently operable. The Flutter app handles local configuration CRUD. HTTP integration between app and API (fetching and displaying forecasts) is the next planned step — it will require adding an HTTP client package (e.g. `dio` or `http`) to `pubspec.yaml` and a forecast service in `lib/services/`.
