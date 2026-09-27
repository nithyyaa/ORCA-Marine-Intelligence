import { NextResponse } from "next/server";

type JsonObject = Record<string, any>;

async function readJson(response: Response): Promise<JsonObject | null> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchEndpoint(
  baseUrl: string,
  path: string,
  cookie: string
): Promise<JsonObject | null> {
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      cache: "no-store",
      headers: {
        Cookie: cookie,
      },
    });

    if (!response.ok) {
      return null;
    }

    return await readJson(response);
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const baseUrl = new URL(request.url).origin;
  const cookie = request.headers.get("cookie") ?? "";

  try {
    const [
      safety,
      weather,
      ocean,
      tide,
      hazard,
      geofence,
      fishing,
    ] = await Promise.all([
      fetchEndpoint(baseUrl, "/api/safety", cookie),
      fetchEndpoint(baseUrl, "/api/weather", cookie),
      fetchEndpoint(baseUrl, "/api/ocean", cookie),
      fetchEndpoint(baseUrl, "/api/tide", cookie),
      fetchEndpoint(baseUrl, "/api/hazard", cookie),
      fetchEndpoint(baseUrl, "/api/geofence", cookie),
      fetchEndpoint(baseUrl, "/api/fishing-intelligence", cookie),
    ]);

    const location =
      safety?.location ??
      weather?.location ??
      ocean?.location ??
      geofence?.location ??
      null;

    const latitude =
      safety?.latitude ??
      weather?.latitude ??
      ocean?.latitude ??
      geofence?.latitude ??
      null;

    const longitude =
      safety?.longitude ??
      weather?.longitude ??
      ocean?.longitude ??
      geofence?.longitude ??
      null;

    const hazards = Array.isArray(hazard?.hazards)
      ? hazard.hazards
      : [];

    const pfzZones = Array.isArray(fishing?.zones)
      ? fishing.zones
      : [];

    const availableSources = [
      safety && "Safety API",
      weather && "Weather API",
      ocean && "Ocean API",
      tide && "Tide API",
      hazard && "Hazard API",
      geofence && "Geofence API",
      fishing && "Fishing Intelligence API",
    ].filter(Boolean);

    const unavailableSources = [
      !safety && "Safety",
      !weather && "Weather",
      !ocean && "Ocean",
      !tide && "Tide",
      !hazard && "Hazards",
      !geofence && "Geofence",
      !fishing && "Fishing Intelligence",
    ].filter(Boolean);

    const reportReady =
      availableSources.length > 0;

    const report = {
      reportType: "Daily Marine Intelligence Report",

      generatedAt: new Date().toISOString(),

      live: reportReady,

      ready: reportReady,

      prototype: true,

      location: {
        name: location,
        latitude,
        longitude,
      },

      safety: safety
        ? {
            score: safety.safetyScore ?? null,
            risk: safety.risk ?? null,
            confidence: safety.confidence ?? null,
            recommendation:
              safety.recommendation ?? null,
            factors: Array.isArray(safety.factors)
              ? safety.factors
              : [],
            availableFactorCount:
              safety.availableFactorCount ?? null,
            expectedFactorCount:
              safety.expectedFactorCount ?? null,
          }
        : null,

      weather: weather
        ? {
            location: weather.location ?? null,
            temperature: weather.temperature ?? null,
            temperatureMax:
              weather.temperatureMax ?? null,
            temperatureMin:
              weather.temperatureMin ?? null,
            windSpeed: weather.windSpeed ?? null,
            windDirection:
              weather.windDirection ?? null,
            precipitationProbability:
              weather.precipitationProbability ?? null,
            weatherCode:
              weather.weatherCode ?? null,
            time: weather.time ?? weather.date ?? null,
            source: weather.source ?? null,
            generatedAt:
              weather.generatedAt ?? null,
          }
        : null,

      ocean: ocean
        ? {
            waveHeight:
              ocean.waveHeight ?? null,
            waveDirection:
              ocean.waveDirection ?? null,
            wavePeriod:
              ocean.wavePeriod ?? null,
            seaSurfaceTemperature:
              ocean.sst ?? null,
            oceanCurrentVelocity:
              ocean.oceanCurrentVelocity ?? null,
            oceanCurrentDirection:
              ocean.oceanCurrentDirection ?? null,
            time: ocean.time ?? null,
            source: ocean.source ?? null,
            generatedAt:
              ocean.generatedAt ?? null,
          }
        : null,

      tide: tide
        ? {
            tides: Array.isArray(tide.tides)
              ? tide.tides
              : [],
            modelDerived:
              tide.modelDerived ?? false,
            source: tide.source ?? null,
            generatedAt:
              tide.generatedAt ?? null,
          }
        : null,

      hazards: {
        overallSeverity:
          hazard?.overallSeverity ??
          hazard?.riskLevel ??
          "UNKNOWN",

        recommendation:
          hazard?.recommendation ?? null,

        items: hazards,

        dataAvailability:
          hazard?.dataAvailability ?? null,

        sources: hazard?.sources ?? null,

        generatedAt:
          hazard?.generatedAt ?? null,
      },

      geofence: geofence
        ? {
            status:
              geofence.geofenceStatus ??
              null,

            violationCount:
              geofence.violationCount ?? 0,

            approachingCount:
              geofence.approachingCount ?? 0,

            availableZoneTypes:
              geofence.availableZoneTypes ?? [],

            unavailableZoneTypes:
              geofence.unavailableZoneTypes ?? [],

            insideZones:
              Array.isArray(geofence.insideZones)
                ? geofence.insideZones
                : [],

            approachingZones:
              Array.isArray(
                geofence.approachingZones
              )
                ? geofence.approachingZones
                : [],

            engine:
              geofence.geofencing?.engine ??
              "PostGIS UnifiedGeofence Engine",
          }
        : null,

      fishing: fishing
        ? {
            source: fishing.source ?? null,

            prototypeModel:
              fishing.prototypeModel ?? false,

            note: fishing.note ?? null,

            zones: pfzZones,

            generatedAt:
              fishing.generatedAt ?? null,
          }
        : null,

      dataAvailability: {
        safety: Boolean(safety),
        weather: Boolean(weather),
        ocean: Boolean(ocean),
        tide: Boolean(tide),
        hazards: Boolean(hazard),
        geofence: Boolean(geofence),
        fishing: Boolean(fishing),
      },

      sources: {
        available: availableSources,
        unavailable: unavailableSources,
      },

      summary: {
        safetyRisk:
          safety?.risk ?? "UNKNOWN",

        safetyScore:
          safety?.safetyScore ?? null,

        hazardSeverity:
          hazard?.overallSeverity ??
          hazard?.riskLevel ??
          "UNKNOWN",

        hazardCount: hazards.length,

        pfzCount: pfzZones.length,

        geofenceViolations:
          geofence?.violationCount ?? 0,

        geofenceApproaches:
          geofence?.approachingCount ?? 0,
      },
    };

    return NextResponse.json(report);
  } catch (error) {
    console.error("Reports API error:", error);

    return NextResponse.json(
      {
        live: false,
        ready: false,
        reportType:
          "Daily Marine Intelligence Report",
        error:
          "Unable to generate marine intelligence report.",
        generatedAt: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}