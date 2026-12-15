import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Car,
  Compass,
  Footprints,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { Button, Input, SegmentedTabs, SurfaceCard } from '../ui/index.ts';

export type CairoCategoryId = 'landmarks' | 'transit' | 'dining' | 'airport';
type MapLayerMode = 'roadmap' | 'hybrid' | 'satellite';
type RouteTravelMode = 'WALKING' | 'DRIVING';

interface DiscoveredPlace {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  rating: number | null;
  userRatingCount: number | null;
  primaryType: string | null;
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
  travelMode: RouteTravelMode;
}

const CAIRO_VIEWPORT_CENTER: google.maps.LatLngLiteral = { lat: 30.0444, lng: 31.2357 };

const CATEGORY_QUERIES: Record<CairoCategoryId, string> = {
  landmarks: 'museums and historic landmarks near Tahrir Square Downtown Cairo',
  transit: 'Cairo Metro stations near Tahrir Square Downtown Cairo',
  dining: 'cafes and restaurants near Qasr El Nil Downtown Cairo',
  airport: 'Cairo International Airport Terminal',
};

// Session-scoped in-memory lookup caches (avoiding global JS Map shadowing)
const sessionAnchorCache: Record<string, DiscoveredPlace> = {};
const sessionPlacesCache: Record<string, DiscoveredPlace[]> = {};
const anchorInFlight: Record<string, Promise<DiscoveredPlace | null> | undefined> = {};
const placesInFlight: Record<string, Promise<DiscoveredPlace[]> | undefined> = {};

function extractLatLngLiteral(
  loc: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined,
): google.maps.LatLngLiteral | null {
  if (!loc) return null;
  const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return { lat, lng };
}

function isQuotaError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : JSON.stringify(err ?? '');
  return /429|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QuotaExceeded|OverQuotaMapError|quota/i.test(
    msg,
  );
}

function reportQuotaIfNeeded(err: unknown) {
  if (isQuotaError(err) && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function serializeLatLng(pt: google.maps.LatLngLiteral | null): string {
  if (!pt) return '';
  return `${pt.lat.toFixed(6)},${pt.lng.toFixed(6)}`;
}

interface MarkerWithRefProps {
  place: DiscoveredPlace;
  isHotel?: boolean;
  isSelected?: boolean;
  zIndex?: number;
  onSelect: (place: DiscoveredPlace, marker: google.maps.marker.AdvancedMarkerElement) => void;
}

function PlaceAdvancedMarker({
  place,
  isHotel = false,
  isSelected = false,
  zIndex = 1,
  onSelect,
}: MarkerWithRefProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={place.location}
      title={place.displayName}
      zIndex={zIndex}
      onClick={() => {
        if (marker) {
          onSelect(place, marker);
        }
      }}
    >
      {isHotel ? (
        <Pin
          background="#b45309"
          borderColor="#78350f"
          glyphColor="#ffffff"
          scale={1.2}
        />
      ) : (
        <Pin
          background={isSelected ? '#18181b' : '#ffffff'}
          borderColor={isSelected ? '#d97706' : '#78716c'}
          glyphColor={isSelected ? '#fbbf24' : '#44403c'}
          scale={isSelected ? 1.12 : 0.96}
        />
      )}
    </AdvancedMarker>
  );
}

interface RouteOverlayProps {
  origin: google.maps.LatLngLiteral | null;
  destination: google.maps.LatLngLiteral | null;
  travelMode: RouteTravelMode;
  language: string;
  onSummary: (summary: RouteSummary | null) => void;
  onLoadingChange: (loading: boolean) => void;
  onError: (message: string | null) => void;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function RouteOverlay({
  origin,
  destination,
  travelMode,
  language,
  onSummary,
  onLoadingChange,
  onError,
}: RouteOverlayProps) {
  const map = useMap('cairo-hotel-map');
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onSummaryRef = useRef(onSummary);
  const onLoadingRef = useRef(onLoadingChange);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onSummaryRef.current = onSummary;
    onLoadingRef.current = onLoadingChange;
    onErrorRef.current = onError;
  });

  const originKey = serializeLatLng(origin);
  const destKey = serializeLatLng(destination);

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onSummaryRef.current(null);
      onErrorRef.current(null);
      onLoadingRef.current(false);
      return;
    }

    if (!routesLib || !map) {
      return;
    }

    const requestKey = `${originKey}->${destKey}:${travelMode}:${language}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      onLoadingRef.current(false);
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current!,
        destination: destinationRef.current!,
        travelMode,
        language,
        region: 'eg',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);
    onLoadingRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onSummaryRef.current(null);
          onErrorRef.current('No route found between these locations.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: travelMode === 'WALKING' ? '#b45309' : '#2563eb',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 56);
        }

        onSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          travelMode,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);
        onSummaryRef.current(null);
        reportQuotaIfNeeded(err);
        onErrorRef.current(
          err instanceof Error ? err.message : 'Unable to calculate route.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode, language]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function formatDistance(meters: number, isAr: boolean): string {
  if (meters < 1000) {
    return `${Math.round(meters)} ${isAr ? 'م' : 'm'}`;
  }
  return `${(meters / 1000).toFixed(1)} ${isAr ? 'كم' : 'km'}`;
}

function formatDuration(millis: number, isAr: boolean): string {
  const mins = Math.max(1, Math.round(millis / 60000));
  if (mins < 60) {
    return `${mins} ${isAr ? 'دقيقة' : 'min'}`;
  }
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return isAr ? `${hrs} س ${rem} د` : `${hrs}h ${rem}m`;
}

export function DowntownCairoMap({
  variant = 'compact',
}: {
  variant?: 'compact' | 'full';
}) {
  const { locale, theme, settings, setPublicPage } = useApp();
  const isAr = locale === 'ar';

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const loadingStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const map = useMap('cairo-hotel-map');

  const [category, setCategory] = useState<CairoCategoryId>('landmarks');
  const [customQuery, setCustomQuery] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState<string | null>(null);
  const [mapTypeId, setMapTypeId] = useState<MapLayerMode>('roadmap');

  const [hotelPlace, setHotelPlace] = useState<DiscoveredPlace | null>(null);
  const [places, setPlaces] = useState<DiscoveredPlace[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [selectedPlace, setSelectedPlace] = useState<DiscoveredPlace | null>(null);
  const [infoAnchor, setInfoAnchor] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  const [routeTarget, setRouteTarget] = useState<google.maps.LatLngLiteral | null>(null);
  const [travelMode, setTravelMode] = useState<RouteTravelMode>('WALKING');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const lastAnchorKeyRef = useRef<string | null>(null);
  const lastSearchKeyRef = useRef<string | null>(null);

  const hotelAddressQuery =
    settings?.address?.en || '14 Qasr El Nil St, Downtown, Cairo, Egypt';
  const hotelBrandName = settings?.brandName || 'Midtown Suites Cairo';

  // Sync Hotel Anchor Location via live Places API (New) Text Search
  useEffect(() => {
    if (!placesLib) return;
    const anchorKey = `${hotelAddressQuery}:${locale}:${retryCounter}`;
    if (lastAnchorKeyRef.current === anchorKey) return;

    const cached = sessionAnchorCache[anchorKey];
    if (cached) {
      lastAnchorKeyRef.current = anchorKey;
      setHotelPlace(cached);
      return;
    }

    let cancelled = false;
    let promise = anchorInFlight[anchorKey];
    if (!promise) {
      promise = placesLib.Place.searchByText({
        textQuery: hotelAddressQuery,
        fields: ['id', 'displayName', 'location', 'formattedAddress'],
        maxResultCount: 1,
        language: locale,
        region: 'eg',
      })
        .then(({ places: found }) => {
          const first = found?.[0];
          const literal = extractLatLngLiteral(first?.location);
          if (!first || !literal) return null;
          const mapped: DiscoveredPlace = {
            id: first.id || 'hotel-anchor',
            displayName: hotelBrandName,
            formattedAddress: first.formattedAddress || hotelAddressQuery,
            location: literal,
            rating: null,
            userRatingCount: null,
            primaryType: isAr ? 'الفندق الرئيسي' : 'Hotel Property',
          };
          sessionAnchorCache[anchorKey] = mapped;
          return mapped;
        })
        .finally(() => {
          delete anchorInFlight[anchorKey];
        });
      anchorInFlight[anchorKey] = promise;
    }

    promise
      .then((mapped) => {
        if (cancelled) return;
        lastAnchorKeyRef.current = anchorKey;
        if (mapped) {
          setHotelPlace(mapped);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastAnchorKeyRef.current = anchorKey;
        reportQuotaIfNeeded(err);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, hotelAddressQuery, hotelBrandName, locale, isAr, retryCounter]);

  const effectiveQuery = activeSearchQuery || CATEGORY_QUERIES[category];

  // Fetch live Cairo landmarks / transit / dining / search via Places API (New)
  useEffect(() => {
    if (!placesLib) return;
    const searchKey = `${effectiveQuery}:${locale}:${retryCounter}`;
    if (lastSearchKeyRef.current === searchKey) return;

    const cached = sessionPlacesCache[searchKey];
    if (cached) {
      lastSearchKeyRef.current = searchKey;
      setPlaces(cached);
      setPlacesError(null);
      setPlacesLoading(false);
      if (cached.length > 0) {
        setSelectedPlace(cached[0]);
      }
      return;
    }

    let cancelled = false;
    setPlacesLoading(true);
    setPlacesError(null);

    let promise = placesInFlight[searchKey];
    if (!promise) {
      promise = placesLib.Place.searchByText({
        textQuery: effectiveQuery,
        fields: [
          'id',
          'displayName',
          'location',
          'formattedAddress',
          'rating',
          'userRatingCount',
          'primaryTypeDisplayName',
        ],
        locationBias: hotelPlace?.location || CAIRO_VIEWPORT_CENTER,
        maxResultCount: 8,
        language: locale,
        region: 'eg',
      })
        .then(({ places: found }) => {
          const mapped: DiscoveredPlace[] = [];
          for (const p of found ?? []) {
            const literal = extractLatLngLiteral(p.location);
            if (!literal) continue;
            mapped.push({
              id: p.id,
              displayName: p.displayName || p.formattedAddress || 'Cairo Place',
              formattedAddress: p.formattedAddress || '',
              location: literal,
              rating: typeof p.rating === 'number' ? p.rating : null,
              userRatingCount:
                typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
              primaryType: p.primaryTypeDisplayName || null,
            });
          }
          sessionPlacesCache[searchKey] = mapped;
          return mapped;
        })
        .finally(() => {
          delete placesInFlight[searchKey];
        });
      placesInFlight[searchKey] = promise;
    }

    promise
      .then((mapped) => {
        if (cancelled) return;
        lastSearchKeyRef.current = searchKey;
        setPlaces(mapped);
        setPlacesLoading(false);
        setSelectedPlace(mapped[0] ?? null);
        setInfoAnchor(null);
        setRouteTarget(null);
        setRouteSummary(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastSearchKeyRef.current = searchKey;
        setPlacesLoading(false);
        reportQuotaIfNeeded(err);
        setPlacesError(
          isAr
            ? 'تعذر تحميل نتائج الخريطة في الوقت الحالي.'
            : 'Unable to load nearby places right now.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, effectiveQuery, locale, isAr, hotelPlace?.location, retryCounter]);

  // Fit bounds when hotel anchor + discovered places update (and no route is active)
  useEffect(() => {
    if (!map || routeTarget || (places.length === 0 && !hotelPlace)) return;
    if (typeof google === 'undefined' || !google.maps?.LatLngBounds) return;
    const bounds = new google.maps.LatLngBounds();
    if (hotelPlace) bounds.extend(hotelPlace.location);
    places.forEach((p) => bounds.extend(p.location));
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 48);
    }
  }, [map, hotelPlace, places, routeTarget]);

  const handleMarkerSelect = useCallback(
    (place: DiscoveredPlace, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedPlace(place);
      setInfoAnchor(marker);
      map?.panTo(place.location);
    },
    [map],
  );

  const handleListSelect = useCallback(
    (place: DiscoveredPlace) => {
      setSelectedPlace(place);
      setInfoAnchor(null);
      map?.panTo(place.location);
      map?.setZoom(15);
    },
    [map],
  );

  const handleComputeRoute = useCallback(
    (place: DiscoveredPlace, mode: RouteTravelMode) => {
      setSelectedPlace(place);
      setTravelMode(mode);
      setRouteTarget(place.location);
    },
    [],
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customQuery.trim();
    if (!trimmed) {
      setActiveSearchQuery(null);
      return;
    }
    setActiveSearchQuery(
      trimmed.toLowerCase().includes('cairo') ? trimmed : `${trimmed} Cairo Egypt`,
    );
  };

  const categoryTabs = useMemo(
    () => [
      { value: 'landmarks' as CairoCategoryId, label: isAr ? 'المعالم والمتاحف' : 'Landmarks' },
      { value: 'transit' as CairoCategoryId, label: isAr ? 'المترو والمواصلات' : 'Metro' },
      { value: 'dining' as CairoCategoryId, label: isAr ? 'مطاعم ومقاهي' : 'Dining' },
      { value: 'airport' as CairoCategoryId, label: isAr ? 'المطار' : 'Airport' },
    ],
    [isAr],
  );

  const layerTabs = useMemo(
    () => [
      { value: 'roadmap' as MapLayerMode, label: isAr ? 'خريطة' : 'Map' },
      { value: 'hybrid' as MapLayerMode, label: isAr ? 'هجين' : 'Hybrid' },
      { value: 'satellite' as MapLayerMode, label: isAr ? 'قمر صناعي' : 'Satellite' },
    ],
    [isAr],
  );

  const sortedPlaces = useMemo(
    () => [...places].sort((a, b) => b.location.lat - a.location.lat),
    [places],
  );

  if (!apiKey) {
    return (
      <SurfaceCard className="p-6 text-sm text-stone-600 dark:text-stone-400">
        {isAr
          ? 'يلزم إعداد مفتاح Google Maps لعرض الخريطة التفاعلية لوسط القاهرة.'
          : 'Google Maps API key is required to display the interactive Downtown Cairo map.'}
      </SurfaceCard>
    );
  }

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <SurfaceCard className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            {isAr ? 'تعذر تشغيل خرائط جوجل' : 'Google Maps could not be initialized'}
          </p>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {settings ? pickLocalized(settings.address, locale) : hotelAddressQuery}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setPublicPage('contact')}>
          {isAr ? 'تواصل مع الاستقبال' : 'Ask Front Desk'}
        </Button>
      </SurfaceCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedTabs
          value={category}
          onChange={(v) => {
            setActiveSearchQuery(null);
            setCustomQuery('');
            setCategory(v as CairoCategoryId);
          }}
          items={categoryTabs}
        />

        <div className="flex flex-wrap items-center gap-2">
          {variant === 'full' && (
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative w-56 sm:w-64">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث في وسط القاهرة...' : 'Search Downtown Cairo...'}
                  className="ps-8 py-1.5 text-xs"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary">
                {isAr ? 'بحث' : 'Find'}
              </Button>
              {activeSearchQuery && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setCustomQuery('');
                    setActiveSearchQuery(null);
                  }}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              )}
            </form>
          )}

          <SegmentedTabs
            value={mapTypeId}
            onChange={(v) => setMapTypeId(v as MapLayerMode)}
            items={layerTabs}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div
          className={`lg:col-span-7 relative rounded-xl border border-stone-200 dark:border-zinc-800 overflow-hidden bg-stone-100 dark:bg-zinc-900 ${
            variant === 'full' ? 'h-[440px] sm:h-[500px]' : 'h-[360px] sm:h-[400px]'
          }`}
        >
          <GoogleMap
            id="cairo-hotel-map"
            mapId="DEMO_MAP_ID"
            defaultCenter={CAIRO_VIEWPORT_CENTER}
            defaultZoom={14}
            mapTypeId={mapTypeId}
            colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
            gestureHandling="greedy"
            streetViewControl={variant === 'full'}
            mapTypeControl={false}
            fullscreenControl={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
            onClick={() => setInfoAnchor(null)}
          >
            {hotelPlace && (
              <PlaceAdvancedMarker
                place={hotelPlace}
                isHotel
                zIndex={1000}
                onSelect={handleMarkerSelect}
              />
            )}

            {sortedPlaces.map((p, idx) => {
              const isSel = selectedPlace?.id === p.id;
              return (
                <PlaceAdvancedMarker
                  key={p.id}
                  place={p}
                  isSelected={isSel}
                  zIndex={isSel ? 950 : idx + 1}
                  onSelect={handleMarkerSelect}
                />
              );
            })}

            {infoAnchor && selectedPlace && (
              <InfoWindow
                anchor={infoAnchor}
                pixelOffset={[0, -4]}
                onCloseClick={() => setInfoAnchor(null)}
              >
                <div className="max-w-[240px] space-y-1.5 text-stone-900 p-0.5">
                  <p className="text-xs font-semibold leading-snug">
                    {selectedPlace.displayName}
                  </p>
                  {selectedPlace.primaryType && (
                    <p className="text-[11px] text-amber-800 font-medium">
                      {selectedPlace.primaryType}
                    </p>
                  )}
                  {selectedPlace.formattedAddress && (
                    <p className="text-[11px] text-stone-600 leading-snug">
                      {selectedPlace.formattedAddress}
                    </p>
                  )}
                  {selectedPlace.rating !== null && (
                    <p className="text-[11px] text-stone-700 flex items-center gap-1 tabular-nums">
                      <Star className="w-3 h-3 text-amber-600 fill-amber-600" />
                      <span>{selectedPlace.rating.toFixed(1)}</span>
                      {selectedPlace.userRatingCount !== null && (
                        <span className="text-stone-500">
                          ({selectedPlace.userRatingCount})
                        </span>
                      )}
                    </p>
                  )}
                  {hotelPlace && selectedPlace.id !== hotelPlace.id && (
                    <div className="pt-1 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleComputeRoute(selectedPlace, 'WALKING')}
                        className="px-2 py-1 rounded bg-amber-700 text-white text-[11px] font-medium cursor-pointer"
                      >
                        {isAr ? 'مسار مشي' : 'Walk Route'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleComputeRoute(selectedPlace, 'DRIVING')}
                        className="px-2 py-1 rounded bg-stone-900 text-white text-[11px] font-medium cursor-pointer"
                      >
                        {isAr ? 'بالسيارة' : 'Drive'}
                      </button>
                    </div>
                  )}
                </div>
              </InfoWindow>
            )}

            <RouteOverlay
              origin={hotelPlace?.location ?? null}
              destination={routeTarget}
              travelMode={travelMode}
              language={locale}
              onSummary={setRouteSummary}
              onLoadingChange={setRouteLoading}
              onError={setRouteError}
            />
          </GoogleMap>

          {hotelPlace && (
            <div className="absolute bottom-3 start-3 z-10 bg-white/95 dark:bg-zinc-900/95 backdrop-blur border border-stone-200 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs flex items-center gap-2 shadow-sm">
              <MapPin className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
              <span className="font-semibold text-stone-900 dark:text-stone-100">
                {hotelBrandName}
              </span>
            </div>
          )}
        </div>

        <SurfaceCard className="lg:col-span-5 p-5 flex flex-col justify-between gap-4 max-h-[500px]">
          <div className="space-y-3 overflow-y-auto pe-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span>
                  {activeSearchQuery
                    ? isAr
                      ? 'نتائج البحث المباشر'
                      : 'Live Place Results'
                    : isAr
                      ? 'أماكن قريبة على الخريطة'
                      : 'Nearby Places on Map'}
                </span>
              </h3>
              {placesLoading && (
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {isAr ? 'جاري التحميل...' : 'Loading...'}
                </span>
              )}
            </div>

            {placesError ? (
              <div className="p-4 rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-900 space-y-2">
                <p className="text-xs text-stone-600 dark:text-stone-400">{placesError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    lastSearchKeyRef.current = null;
                    lastAnchorKeyRef.current = null;
                    setRetryCounter((c) => c + 1);
                  }}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {places.map((p) => {
                  const isSel = selectedPlace?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleListSelect(p)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleListSelect(p);
                        }
                      }}
                      className={`py-2.5 px-2.5 rounded-lg cursor-pointer transition-colors space-y-1 ${
                        isSel
                          ? 'bg-amber-50/70 dark:bg-amber-950/30'
                          : 'hover:bg-stone-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                            {p.displayName}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-1">
                            {p.formattedAddress}
                          </p>
                        </div>
                        {p.rating !== null && (
                          <span className="text-xs font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1 shrink-0 tabular-nums">
                            <Star className="w-3 h-3 fill-amber-600 text-amber-600" />
                            {p.rating.toFixed(1)}
                          </span>
                        )}
                      </div>

                      {isSel && hotelPlace && (
                        <div className="pt-1.5 flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant={
                              routeTarget && travelMode === 'WALKING'
                                ? 'secondary'
                                : 'outline'
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              handleComputeRoute(p, 'WALKING');
                            }}
                          >
                            <Footprints className="w-3.5 h-3.5" />
                            <span>{isAr ? 'مشي من الفندق' : 'Walk'}</span>
                          </Button>
                          <Button
                            size="sm"
                            variant={
                              routeTarget && travelMode === 'DRIVING'
                                ? 'secondary'
                                : 'outline'
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              handleComputeRoute(p, 'DRIVING');
                            }}
                          >
                            <Car className="w-3.5 h-3.5" />
                            <span>{isAr ? 'بالسيارة' : 'Drive'}</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-stone-200 dark:border-zinc-800 pt-3 space-y-2">
            {routeLoading && (
              <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 animate-pulse text-amber-700" />
                <span>{isAr ? 'جاري حساب المسار...' : 'Calculating live route...'}</span>
              </p>
            )}

            {routeError && (
              <p className="text-xs text-red-700 dark:text-red-400">{routeError}</p>
            )}

            {routeSummary && selectedPlace && (
              <div className="flex items-center justify-between gap-2 bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs">
                <div className="space-y-0.5">
                  <p className="font-semibold text-stone-900 dark:text-stone-100">
                    {selectedPlace.displayName}
                  </p>
                  <p className="text-stone-600 dark:text-stone-400 tabular-nums">
                    {formatDistance(routeSummary.distanceMeters, isAr)} ·{' '}
                    {formatDuration(routeSummary.durationMillis, isAr)} (
                    {routeSummary.travelMode === 'WALKING'
                      ? isAr
                        ? 'سيراً'
                        : 'Walking'
                      : isAr
                        ? 'قيادة'
                        : 'Driving'}
                    )
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setRouteTarget(null);
                    setRouteSummary(null);
                  }}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}

            {!routeSummary && !routeLoading && selectedPlace && (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {selectedPlace.displayName}
                {selectedPlace.primaryType ? ` · ${selectedPlace.primaryType}` : ''}
              </p>
            )}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
