import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ApiError, trackingApi, usersApi } from "@/lib/api";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { UserLookupInput } from "@/components/lookup-inputs";
import { useI18n } from "@/lib/i18n";
import { MapPin, Navigation, Calendar, Award } from "lucide-react";

declare global {
  interface Window {
    L: any;
  }
}

export const Route = createFileRoute("/_app/tracking")({
  validateSearch: (search: Record<string, unknown>) => ({
    delegateId: search.delegateId ? String(search.delegateId) : undefined,
  }),
  component: TrackingPage,
});

// Leaflet Map Component using OpenStreetMap (OSM)
function LeafletMap({ points }: { points: any[] }) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [leafletLoaded, setLeafletLoaded] = useState(false);

  // Load Leaflet dynamically from CDN
  useEffect(() => {
    if (window.L) {
      setLeafletLoaded(true);
      return;
    }

    // Leaflet CSS
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    link.crossOrigin = "";
    document.head.appendChild(link);

    // Leaflet JS
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.crossOrigin = "";
    script.onload = () => {
      setLeafletLoaded(true);
    };
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;

    // Initialize map instance
    if (!mapRef.current) {
      mapRef.current = window.L.map(mapContainerRef.current).setView([30.0444, 31.2357], 13);
      window.L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        attribution: '&copy; Google Maps'
      }).addTo(mapRef.current);
    }

    const L = window.L;
    const map = mapRef.current;

    // Clear old polyline and markers
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }
    markersRef.current.forEach((marker) => map.removeLayer(marker));
    markersRef.current = [];

    // Parse path points
    const latLngs = points
      .map((p) => [Number(p.latitude), Number(p.longitude)])
      .filter(([lat, lng]) => !isNaN(lat) && !isNaN(lng));

    if (latLngs.length > 0) {
      // Draw path polyline snapped to streets
      polylineRef.current = L.polyline(latLngs, { color: "#2563eb", weight: 6, opacity: 0.85 }).addTo(map);

      // Start Pin Marker (Green)
      const startMarker = L.marker(latLngs[0], {
        icon: L.divIcon({
          className: "flex items-center justify-center",
          html: `<div style="background-color: #22c55e; width: 14px; height: 14px; border-radius: 50%; border: 2.5px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.4);"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        }),
      }).addTo(map).bindPopup("Start Point / نقطة البداية");
      markersRef.current.push(startMarker);

      // End Pin Marker (Red)
      if (latLngs.length > 1) {
        const endMarker = L.marker(latLngs[latLngs.length - 1], {
          icon: L.divIcon({
            className: "flex items-center justify-center",
            html: `<div style="background-color: #ef4444; width: 14px; height: 14px; border-radius: 50%; border: 2.5px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.4);"></div>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
        }).addTo(map).bindPopup("End Point / نقطة النهاية");
        markersRef.current.push(endMarker);
      }

      // Auto zoom/pan map to path bounds
      map.fitBounds(polylineRef.current.getBounds(), { padding: [40, 40] });
    } else {
      // Fallback center
      map.setView([30.0444, 31.2357], 12);
    }
  }, [leafletLoaded, points]);

  return (
    <div className="relative w-full h-[480px] rounded-xl border border-slate-200 shadow-sm overflow-hidden bg-slate-100">
      {!leafletLoaded && (
        <div className="absolute inset-0 flex items-center justify-center text-slate-500 font-medium bg-slate-50/90">
          Loading map...
        </div>
      )}
      <div ref={mapContainerRef} className="w-full h-full" style={{ zIndex: 1 }} />
    </div>
  );
}

function TrackingPage() {
  const { delegateId: searchDelegateId } = Route.useSearch();
  const { locale } = useI18n();

  const [delegateId, setDelegateId] = useState("");
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [routes, setRoutes] = useState<any[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [error, setError] = useState("");

  // Time filter states ("all" | "today" | "week" | "month")
  const [timeFilter, setTimeFilter] = useState("all");

  // Addresses and snapped points states
  const [startAddress, setStartAddress] = useState("");
  const [endAddress, setEndAddress] = useState("");
  const [snappedPoints, setSnappedPoints] = useState<any[]>([]);

  // Intermediate points address resolution states
  const [visiblePointsCount, setVisiblePointsCount] = useState(5);
  const [resolvedAddresses, setResolvedAddresses] = useState<Record<number, string>>({});
  const [loadingPointsAddress, setLoadingPointsAddress] = useState<Record<number, boolean>>({});

  // Filter routes based on selected time filter
  const filteredRoutes = routes.filter((r) => {
    const routeDate = new Date(r.startedAt);
    const now = new Date();
    
    if (timeFilter === "today") {
      return routeDate.toDateString() === now.toDateString();
    }
    if (timeFilter === "week") {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 7);
      return routeDate >= sevenDaysAgo;
    }
    if (timeFilter === "month") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(now.getDate() - 30);
      return routeDate >= thirtyDaysAgo;
    }
    return true; // "all"
  });

  // Load delegate details when ID changes
  const loadDelegateDetails = async (id: string) => {
    try {
      const res = await usersApi.get(id);
      setSelectedUser((res as any)?.data || res);
    } catch {
      setSelectedUser(null);
    }
  };

  // Load delegate routes history
  const loadDelegateRoutes = async (id: string) => {
    setIsLoading(true);
    setError("");
    try {
      const res = await trackingApi.routeHistory({ userId: id });
      const list = asArray((res as any)?.routes || res);
      setRoutes(list);
    } catch (err: any) {
      setError(err?.message || "Failed to load routes history");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (searchDelegateId) {
      setDelegateId(searchDelegateId);
      loadDelegateDetails(searchDelegateId);
      loadDelegateRoutes(searchDelegateId);
    }
  }, [searchDelegateId]);

  // Handle route switching inside filtered list
  useEffect(() => {
    if (filteredRoutes.length > 0) {
      if (!selectedRoute || !filteredRoutes.some((r) => r.id === selectedRoute.id)) {
        setSelectedRoute(filteredRoutes[0]);
      }
    } else {
      setSelectedRoute(null);
    }
  }, [timeFilter, routes]);

  // Resolve specific intermediate point address
  const resolvePointAddress = async (index: number, lat: number, lng: number) => {
    if (resolvedAddresses[index] || loadingPointsAddress[index]) return;

    setLoadingPointsAddress((prev) => ({ ...prev, [index]: true }));
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17`, {
        headers: {
          "Accept-Language": locale === "ar" ? "ar" : "en",
          "User-Agent": "Masar-Field-Pilot-App"
        }
      });
      const data = await res.json();
      setResolvedAddresses((prev) => ({
        ...prev,
        [index]: data.display_name || `${lat}, ${lng}`
      }));
    } catch {
      setResolvedAddresses((prev) => ({
        ...prev,
        [index]: `${lat}, ${lng}`
      }));
    } finally {
      setLoadingPointsAddress((prev) => ({ ...prev, [index]: false }));
    }
  };

  // Fetch geocoded addresses and snap path points to streets
  useEffect(() => {
    if (!selectedRoute) {
      setStartAddress("");
      setEndAddress("");
      setSnappedPoints([]);
      setResolvedAddresses({});
      setLoadingPointsAddress({});
      setVisiblePointsCount(5);
      return;
    }

    const fetchRouteDetails = async () => {
      setIsMapLoading(true);
      setResolvedAddresses({});
      setLoadingPointsAddress({});
      setVisiblePointsCount(5);

      const rawPts = selectedRoute.points || [];
      const latLngs = rawPts
        .map((p: any) => [Number(p.latitude), Number(p.longitude)])
        .filter((p: number[]) => !isNaN(p[0]) && !isNaN(p[1]));

      // 1. Reverse Geocode Start Point
      if (selectedRoute.startLat && selectedRoute.startLng) {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${selectedRoute.startLat}&lon=${selectedRoute.startLng}&zoom=16`, {
            headers: {
              "Accept-Language": locale === "ar" ? "ar" : "en",
              "User-Agent": "Masar-Field-Pilot-App"
            }
          });
          const data = await res.json();
          setStartAddress(data.display_name || `${Number(selectedRoute.startLat).toFixed(4)}, ${Number(selectedRoute.startLng).toFixed(4)}`);
        } catch {
          setStartAddress(`${Number(selectedRoute.startLat).toFixed(4)}, ${Number(selectedRoute.startLng).toFixed(4)}`);
        }
      } else {
        setStartAddress("");
      }

      // 2. Reverse Geocode End Point
      if (selectedRoute.endLat && selectedRoute.endLng) {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${selectedRoute.endLat}&lon=${selectedRoute.endLng}&zoom=16`, {
            headers: {
              "Accept-Language": locale === "ar" ? "ar" : "en",
              "User-Agent": "Masar-Field-Pilot-App"
            }
          });
          const data = await res.json();
          setEndAddress(data.display_name || `${Number(selectedRoute.endLat).toFixed(4)}, ${Number(selectedRoute.endLng).toFixed(4)}`);
        } catch {
          setEndAddress(`${Number(selectedRoute.endLat).toFixed(4)}, ${Number(selectedRoute.endLng).toFixed(4)}`);
        }
      } else {
        setEndAddress("");
      }

      // 3. Query OSRM to snap the points to actual streets (driving from start to end)
      const startLng = selectedRoute.startLng || (rawPts[0] ? Number(rawPts[0].longitude) : null);
      const startLat = selectedRoute.startLat || (rawPts[0] ? Number(rawPts[0].latitude) : null);
      const endLng = selectedRoute.endLng || (rawPts[rawPts.length - 1] ? Number(rawPts[rawPts.length - 1].longitude) : null);
      const endLat = selectedRoute.endLat || (rawPts[rawPts.length - 1] ? Number(rawPts[rawPts.length - 1].latitude) : null);

      if (startLng && startLat && endLng && endLat) {
        try {
          const coordsString = `${startLng},${startLat};${endLng},${endLat}`;
          const osrmUrl = `https://router.projectosrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;
          
          const osrmRes = await fetch(osrmUrl);
          const osrmData = await osrmRes.json();
          
          if (osrmData.code === 'Ok' && osrmData.routes?.[0]?.geometry?.coordinates) {
            const snapped = osrmData.routes[0].geometry.coordinates.map(([lng, lat]: any) => ({
              latitude: lat,
              longitude: lng
            }));
            setSnappedPoints(snapped);
          } else {
            setSnappedPoints(rawPts);
          }
        } catch {
          setSnappedPoints(rawPts);
        }
      } else {
        setSnappedPoints(rawPts);
      }
      setIsMapLoading(false);
    };

    fetchRouteDetails();
  }, [selectedRoute, locale]);

  // Auto-resolve addresses for the first 3 visible points with staggers
  useEffect(() => {
    if (selectedRoute?.points?.length > 0) {
      const firstPoints = selectedRoute.points.slice(0, 3);
      firstPoints.forEach((pt: any, idx: number) => {
        setTimeout(() => {
          resolvePointAddress(idx, Number(pt.latitude), Number(pt.longitude));
        }, idx * 1300);
      });
    }
  }, [selectedRoute]);

  const handleDelegateChange = (val: any) => {
    const id = String(val || "");
    setDelegateId(id);
    if (id) {
      loadDelegateDetails(id);
      loadDelegateRoutes(id);
    } else {
      setSelectedUser(null);
      setRoutes([]);
      setSelectedRoute(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {locale === "ar" ? "تتبع خطوط سير المناديب" : "Delegate Routes Tracking"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {locale === "ar"
              ? "عرض مسارات الحركة الفعلية مطابقة للشوارع والمسافات المقطوعة على خريطة حية."
              : "View actual movement path snapped to streets, distance, and geocoded locations."}
          </p>
        </div>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 font-medium">{error}</div>}

      {/* Control Box with Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 items-end">
          <div className="space-y-2">
            <Label className="font-semibold text-slate-700">
              {locale === "ar" ? "اختر المندوب" : "Select Delegate"}
            </Label>
            <UserLookupInput
              value={delegateId}
              onChange={handleDelegateChange}
              role="representative"
            />
          </div>

          <div className="space-y-2">
            <Label className="font-semibold text-slate-700">
              {locale === "ar" ? "الفترة الزمنية" : "Time Range"}
            </Label>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">{locale === "ar" ? "الكل (جميع المسارات)" : "All routes"}</option>
              <option value="today">{locale === "ar" ? "اليوم" : "Today"}</option>
              <option value="week">{locale === "ar" ? "هذا الأسبوع" : "This Week"}</option>
              <option value="month">{locale === "ar" ? "هذا الشهر" : "This Month"}</option>
            </select>
          </div>

          <div>
            <Button
              variant="outline"
              onClick={() => {
                if (delegateId) {
                  loadDelegateRoutes(delegateId);
                }
              }}
              disabled={isLoading || !delegateId}
              className="h-10 font-semibold"
            >
              {locale === "ar" ? "تحديث" : "Refresh"}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {!delegateId ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <MapPin className="h-10 w-10 mx-auto text-slate-400 mb-3" />
          <p className="font-semibold text-base">
            {locale === "ar" ? "يرجى تحديد المندوب لعرض مسارات حركته" : "Please select a delegate to view route paths"}
          </p>
        </div>
      ) : isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500 shadow-sm">
          <p className="font-medium animate-pulse">
            {locale === "ar" ? "جاري تحميل تفاصيل خط السير والمسارات..." : "Loading route path details..."}
          </p>
        </div>
      ) : filteredRoutes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center text-slate-500">
          <Navigation className="h-10 w-10 mx-auto text-slate-400 mb-3" />
          <p className="font-semibold text-base">
            {locale === "ar" ? "لا توجد مسارات مسجلة لهذا المندوب في الفترة المحددة." : "No recorded routes found for this delegate in the selected range."}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Map Viewer */}
          <div className="lg:col-span-2 space-y-4">
            {isMapLoading ? (
              <div className="flex h-[480px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 font-medium">
                {locale === "ar" ? "جاري حساب تطابق الشوارع ورسم المسار..." : "Matching path with streets and rendering map..."}
              </div>
            ) : (
              <LeafletMap points={snappedPoints} />
            )}
          </div>

          {/* Stats & Detail Panel */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-slate-900 border-b pb-2">
                {locale === "ar" ? "تفاصيل خط السير" : "Route Metrics"}
              </h2>

              {/* Distance Display */}
              <div className="rounded-lg bg-blue-50/80 p-4 flex items-center gap-3">
                <Award className="h-8 w-8 text-blue-600 shrink-0" />
                <div>
                  <span className="text-xs text-blue-600 font-semibold uppercase block">
                    {locale === "ar" ? "المسافة المقطوعة" : "Distance Traveled"}
                  </span>
                  <span className="text-xl font-bold text-blue-900 block mt-0.5">
                    {Number(selectedRoute?.distanceKm || 0).toFixed(2)} km / {locale === "ar" ? "كيلومتر" : "kilometers"}
                  </span>
                </div>
              </div>

              {/* Path locations / geocoded addresses */}
              <div className="space-y-4 pt-2 text-sm">
                <div className="flex items-start gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-slate-500 font-semibold block text-xs">
                      {locale === "ar" ? "بداية المسار (العنوان)" : "Start Location (Address)"}
                    </span>
                    <span className="text-slate-900 font-bold block text-sm mt-0.5 break-words">
                      {startAddress || (locale === "ar" ? "جاري جلب العنوان..." : "Loading address...")}
                    </span>
                    <span className="text-slate-400 block text-xs mt-1">
                      Lat: {Number(selectedRoute?.startLat).toFixed(4)}, Lng: {Number(selectedRoute?.startLng).toFixed(4)}
                    </span>
                    <span className="text-xs text-slate-500 block">
                      {selectedRoute?.startedAt ? new Date(selectedRoute.startedAt).toLocaleString() : "-"}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-slate-500 font-semibold block text-xs">
                      {locale === "ar" ? "نهاية المسار (العنوان)" : "End Location (Address)"}
                    </span>
                    <span className="text-slate-900 font-bold block text-sm mt-0.5 break-words">
                      {endAddress || (locale === "ar" ? "جاري جلب العنوان..." : "Loading address...")}
                    </span>
                    <span className="text-slate-400 block text-xs mt-1">
                      Lat: {Number(selectedRoute?.endLat).toFixed(4)}, Lng: {Number(selectedRoute?.endLng).toFixed(4)}
                    </span>
                    <span className="text-xs text-slate-500 block">
                      {selectedRoute?.endedAt ? new Date(selectedRoute.endedAt).toLocaleString() : "-"}
                    </span>
                  </div>
                </div>

                {selectedRoute?.vehicle && (
                  <div className="border-t pt-3 mt-3">
                    <span className="text-slate-500 font-semibold block text-xs">
                      {locale === "ar" ? "المركبة المستخدمة" : "Associated Vehicle"}
                    </span>
                    <span className="text-slate-900 font-bold block mt-0.5">
                      {selectedRoute.vehicle.brand} {selectedRoute.vehicle.model} ({selectedRoute.vehicle.plateNumber})
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Path Points List with geocoded addresses */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm max-h-[260px] overflow-y-auto space-y-3">
              <h3 className="font-bold text-slate-900 text-sm border-b pb-1.5">
                {locale === "ar" ? "سجل إحداثيات الحركة" : "Path Points History"}
              </h3>
              <div className="space-y-3">
                {(selectedRoute?.points || []).slice(0, visiblePointsCount).map((pt: any, index: number) => (
                  <div key={pt.id || index} className="flex flex-col border-b border-slate-100 pb-2 text-slate-600 last:border-b-0">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>Pt #{pt.sequence || index + 1}</span>
                      <span className="text-slate-400">{new Date(pt.recordedAt).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex flex-col gap-1">
                      <div className="min-h-[16px] text-slate-800 font-medium">
                        {resolvedAddresses[index] ? (
                          resolvedAddresses[index]
                        ) : loadingPointsAddress[index] ? (
                          <span className="text-slate-400 animate-pulse italic">
                            {locale === "ar" ? "جاري جلب العنوان..." : "Resolving address..."}
                          </span>
                        ) : (
                          <button
                            onClick={() => resolvePointAddress(index, Number(pt.latitude), Number(pt.longitude))}
                            className="text-blue-600 hover:underline font-semibold cursor-pointer"
                          >
                            {locale === "ar" ? "🔎 عرض العنوان الفعلي" : "🔎 Show address"}
                          </button>
                        )}
                      </div>
                      <span className="text-slate-400 text-[10px] font-mono">
                        ({Number(pt.latitude).toFixed(5)}, {Number(pt.longitude).toFixed(5)})
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Show More Button */}
              {(selectedRoute?.points || []).length > visiblePointsCount && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setVisiblePointsCount((prev) => prev + 10)}
                  className="w-full text-blue-600 hover:text-blue-700 font-bold mt-2 border border-blue-50 hover:bg-blue-50/50"
                >
                  {locale === "ar" ? "عرض المزيد (+10)" : "Show more (+10)"}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
