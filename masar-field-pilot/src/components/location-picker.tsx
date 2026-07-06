import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Check, Loader2, Navigation, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface LocationPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (lat: number, lng: number, address: string) => void;
  initialLat?: number;
  initialLng?: number;
}

export function LocationPicker({
  isOpen,
  onClose,
  onConfirm,
  initialLat,
  initialLng,
}: LocationPickerProps) {
  const { locale } = useI18n();
  const isAr = locale === "ar";

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  const [loaded, setLoaded] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null
  );
  const [selectedAddress, setSelectedAddress] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);

  // Load Leaflet dynamically
  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    const loadLeaflet = () => {
      if ((window as any).L) {
        if (active) setLoaded(true);
        return;
      }

      // Append Leaflet CSS
      if (!document.getElementById("leaflet-css")) {
        const link = document.createElement("link");
        link.id = "leaflet-css";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      // Append Leaflet JS script
      const scriptId = "leaflet-js";
      let script = document.getElementById(scriptId) as HTMLScriptElement;
      if (!script) {
        script = document.createElement("script");
        script.id = scriptId;
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        document.head.appendChild(script);
      }

      const onLoad = () => {
        const L = (window as any).L;
        if (L) {
          delete L.Icon.Default.prototype._getIconUrl;
          L.Icon.Default.mergeOptions({
            iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
            iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
            shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
          });
          if (active) setLoaded(true);
        }
      };

      script.addEventListener("load", onLoad);
      return () => {
        script.removeEventListener("load", onLoad);
      };
    };

    const cleanup = loadLeaflet();
    return () => {
      active = false;
      if (cleanup) cleanup();
    };
  }, [isOpen]);

  // Reverse Geocoding via Nominatim
  const reverseGeocode = async (lat: number, lng: number) => {
    setIsGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=${
          isAr ? "ar" : "en"
        }`
      );
      const data = await response.json();
      if (data && data.display_name) {
        setSelectedAddress(data.display_name);
      } else {
        setSelectedAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      }
    } catch (err) {
      console.error("Reverse geocoding error:", err);
      setSelectedAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    } finally {
      setIsGeocoding(false);
    }
  };

  // Set selected location on Map
  const selectLocation = (lat: number, lng: number, skipReverse = false) => {
    setCoords({ lat, lng });

    const L = (window as any).L;
    if (!L || !mapRef.current) return;

    // Center map
    mapRef.current.setView([lat, lng], 15);

    // Place or move marker
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(
        mapRef.current
      );
      markerRef.current.on("dragend", () => {
        const position = markerRef.current.getLatLng();
        setCoords({ lat: position.lat, lng: position.lng });
        reverseGeocode(position.lat, position.lng);
      });
    }

    if (!skipReverse) {
      reverseGeocode(lat, lng);
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!isOpen || !loaded || !mapContainerRef.current) return;

    const L = (window as any).L;
    if (!L) return;

    // Default center (Cairo if not specified)
    const defaultLat = coords?.lat || 30.04442;
    const defaultLng = coords?.lng || 31.23571;

    // Create Map
    const map = L.map(mapContainerRef.current).setView(
      [defaultLat, defaultLng],
      coords ? 15 : 12
    );

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    mapRef.current = map;

    // If initial coordinates exist, place the marker
    if (coords) {
      markerRef.current = L.marker([coords.lat, coords.lng], {
        draggable: true,
      }).addTo(map);
      markerRef.current.on("dragend", () => {
        const position = markerRef.current.getLatLng();
        setCoords({ lat: position.lat, lng: position.lng });
        reverseGeocode(position.lat, position.lng);
      });
      // Geocode the initial coordinates
      reverseGeocode(coords.lat, coords.lng);
    }

    // Map Click Listener
    map.on("click", (e: any) => {
      selectLocation(e.latlng.lat, e.latlng.lng);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
    };
  }, [isOpen, loaded]);

  // Search Address/Places
  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchResults([]);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          searchQuery
        )}&format=json&limit=5&accept-language=${isAr ? "ar" : "en"}`
      );
      const data = await response.json();
      setSearchResults(data);
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setIsSearching(false);
    }
  };

  // Get current user location
  const locateUser = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        selectLocation(latitude, longitude);
      },
      (error) => {
        console.error("Error getting location", error);
      }
    );
  };

  const handleConfirm = () => {
    if (coords) {
      onConfirm(coords.lat, coords.lng, selectedAddress);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] w-[95vw] overflow-y-auto sm:max-w-3xl">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-lg font-bold">
            {isAr ? "تحديد الموقع على الخريطة" : "Select Location on Map"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Input
                placeholder={
                  isAr
                    ? "ابحث عن مكان أو شارع أو معلم..."
                    : "Search for a place, street, or landmark..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-9"
              />
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults([]);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button type="submit" disabled={isSearching}>
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isAr ? (
                "بحث"
              ) : (
                "Search"
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={locateUser}
              title={isAr ? "تحديد موقعي الحالي" : "Locate Me"}
            >
              <Navigation className="h-4 w-4" />
            </Button>
          </form>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 divide-y divide-slate-200">
              {searchResults.map((result) => (
                <button
                  key={result.place_id}
                  type="button"
                  onClick={() => {
                    const lat = parseFloat(result.lat);
                    const lon = parseFloat(result.lon);
                    selectLocation(lat, lon, true);
                    setSelectedAddress(result.display_name);
                    setSearchResults([]);
                  }}
                  className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-slate-100 transition-colors"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <span className="truncate">{result.display_name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Map Area */}
          <div className="relative">
            {!loaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50/80 gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <span className="text-sm font-medium text-slate-600">
                  {isAr ? "جاري تحميل الخريطة..." : "Loading Map..."}
                </span>
              </div>
            )}
            <div
              ref={mapContainerRef}
              className="h-[380px] w-full rounded-xl border border-slate-200 shadow-inner bg-slate-100"
              style={{ zIndex: 1 }}
            />
          </div>

          {/* Address Display & Confirm Button */}
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <div className="flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-500">
                    {isAr ? "العنوان المحدد" : "Selected Address"}
                  </p>
                  {isGeocoding ? (
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
                      <span className="text-xs text-slate-400">
                        {isAr ? "جاري جلب العنوان..." : "Fetching address..."}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-sm font-medium text-slate-800 leading-snug break-words">
                      {selectedAddress ||
                        (isAr ? "انقر على الخريطة لتحديد الموقع" : "Click on map to select location")}
                    </p>
                  )}
                </div>
              </div>

              {coords && (
                <div className="text-xs text-slate-500 border-t border-slate-200/60 pt-2 flex gap-4">
                  <span>
                    {isAr ? "خط العرض: " : "Lat: "}
                    <strong className="font-semibold text-slate-700">
                      {coords.lat.toFixed(6)}
                    </strong>
                  </span>
                  <span>
                    {isAr ? "خط الطول: " : "Lng: "}
                    <strong className="font-semibold text-slate-700">
                      {coords.lng.toFixed(6)}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Dialog Action Buttons */}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={!coords || isGeocoding}
            >
              <Check className="mr-2 h-4 w-4" />
              {isAr ? "تأكيد الموقع" : "Confirm Location"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
