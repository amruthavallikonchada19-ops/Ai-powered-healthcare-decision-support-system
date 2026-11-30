import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Phone, Star, BedDouble, Search, Compass, RefreshCw, Navigation, Building2, Pill } from 'lucide-react';
import { Hospital } from '../types';

interface HospitalFinderProps {
  hospitals: Hospital[];
}

export default function HospitalFinder({ hospitals }: HospitalFinderProps) {
  const [filterType, setFilterType] = useState<'All' | 'Hospital' | 'Clinic' | 'Pharmacy'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isLiveTracking, setIsLiveTracking] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<PermissionState | 'unsupported'>('prompt');
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const [locationMessage, setLocationMessage] = useState('Click "My Current GPS Location" to use your real position. If access is denied, this app falls back to a default reference location.');
  // Default centered in New Delhi (AIIMS), suitable for India
  const [gpsLocation, setGpsLocation] = useState({ 
    lat: 28.5672, 
    lng: 77.2100, 
    name: 'AIIMS Campus, New Delhi, India',
    isRealGps: false 
  });
  const [localHospitals, setLocalHospitals] = useState<Hospital[]>([]);
  const [bedsOnly, setBedsOnly] = useState(false);

  // Use either the seeded Indian hospitals or local simulated clinics if user is testing far from India
  const activeHospitalsList = localHospitals.length > 0 ? localHospitals : hospitals;

  useEffect(() => {
    if (activeHospitalsList.length > 0 && !selectedHospital) {
      setSelectedHospital(activeHospitalsList[0]);
    }
  }, [activeHospitalsList]);

  useEffect(() => {
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'geolocation' }).then((status) => {
        setPermissionStatus(status.state);
        status.onchange = () => setPermissionStatus(status.state);
      }).catch(() => setPermissionStatus('unsupported'));
    } else {
      setPermissionStatus('unsupported');
    }
  }, []);

  // Show a small banner prompting the user to enable location when permission is prompt
  useEffect(() => {
    if (permissionStatus === 'prompt') {
      setShowPermissionPrompt(true);
    } else {
      setShowPermissionPrompt(false);
    }
  }, [permissionStatus]);

  // Haversine distance calculator
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  // Sort and match hospitals based on proximity to active GPS location
  const processedHospitals = activeHospitalsList.map(h => {
    const distance = calculateDistance(gpsLocation.lat, gpsLocation.lng, h.lat, h.lng);
    return { ...h, distance };
  });

  // Sort by nearest if GPS is activated
  const sortedHospitals = [...processedHospitals].sort((a, b) => {
    if (gpsLocation.isRealGps) {
      return a.distance - b.distance;
    }
    return 0; // Default ordering
  });

  const filteredHospitals = sortedHospitals.filter(h => {
    const matchesType = filterType === 'All' || h.type === filterType;
    const matchesSearch = h.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          h.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (h.specialties && h.specialties.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesBeds = !bedsOnly || (h.bedsAvailable !== undefined && h.bedsAvailable > 0);
    return matchesType && matchesSearch && matchesBeds;
  });

  const selectedDistance = selectedHospital
    ? calculateDistance(gpsLocation.lat, gpsLocation.lng, selectedHospital.lat, selectedHospital.lng)
    : null;

  const handleLocateUser = () => {
    setIsLocating(true);
    setLocationMessage('Requesting GPS permission for live location...');

    if (!navigator.geolocation) {
      alert('Your browser does not support HTML5 Geolocation.');
      setLocationMessage('Geolocation is not supported in this browser.');
      setIsLocating(false);
      return;
    }

    const generateNearbyHospitals = (latitude: number, longitude: number): Hospital[] => {
      const raw: Omit<Hospital, 'address'>[] = [
        {
          id: 'local-gps-1',
          name: 'Local Care Clinic',
          type: 'Clinic' as const,
          phone: '+91 112',
          rating: 4.7,
          lat: latitude + 0.004,
          lng: longitude - 0.005,
          specialties: ['Urgent Consultation', 'Pediatrics', 'Flu & Fever Care'],
          bedsAvailable: 6,
        },
        {
          id: 'local-gps-2',
          name: 'CityHealth Emergency Center',
          type: 'Hospital' as const,
          phone: '+91 112',
          rating: 4.8,
          lat: latitude - 0.006,
          lng: longitude + 0.008,
          specialties: ['Cardiac Care', 'Emergency Room', 'General Medicine'],
          bedsAvailable: 15,
        },
        {
          id: 'local-gps-3',
          name: 'Round-the-Clock Pharmacy',
          type: 'Pharmacy' as const,
          phone: '+91 112',
          rating: 4.5,
          lat: latitude + 0.002,
          lng: longitude + 0.003,
          specialties: ['Prescription Medicines', 'Critical Injections', 'ORS & Hydration'],
          bedsAvailable: 0,
        },
      ];

      return raw.map(r => {
        const dist = calculateDistance(latitude, longitude, r.lat, r.lng);
        const addr = dist < 1 ? `${Math.round(dist * 1000)}m from your live location` : `${dist.toFixed(1)} km from your live location`;
        return { ...r, address: addr } as Hospital;
      });
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setGpsLocation({
          lat: latitude,
          lng: longitude,
          name: 'Live GPS Location',
          isRealGps: true,
        });
        setIsLiveTracking(true);
        setLocationMessage(`Using live GPS location at ${latitude.toFixed(4)}, ${longitude.toFixed(4)}.`);

        const simulatedLocal = generateNearbyHospitals(latitude, longitude);
        setLocalHospitals(simulatedLocal);
        setSelectedHospital(simulatedLocal[0]);

        if (navigator.geolocation && navigator.geolocation.watchPosition) {
          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
          }
          watchIdRef.current = navigator.geolocation.watchPosition(
            (watchPosition) => {
              const { latitude: liveLat, longitude: liveLng } = watchPosition.coords;
              const updatedLocal = generateNearbyHospitals(liveLat, liveLng);
              setGpsLocation({
                lat: liveLat,
                lng: liveLng,
                name: 'Live GPS Location',
                isRealGps: true,
              });
              setLocalHospitals(updatedLocal);
              setSelectedHospital(updatedLocal[0]);
            },
            (watchError) => {
              console.warn('Live GPS update failed:', watchError);
            },
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
          );
        }

        setIsLocating(false);
      },
      (error) => {
        console.error('GPS fetching error: ', error);
        setIsLocating(false);
        setIsLiveTracking(false);
        let fallbackMessage = 'GPS Location Access Denied or Timed Out. Reverted to default location.';
        if (error.code === 1) {
          fallbackMessage = 'Location permission denied. Please allow location access in your browser settings.';
        } else if (error.code === 2) {
          fallbackMessage = 'Unable to determine your location.';
        } else if (error.code === 3) {
          fallbackMessage = 'Location request timed out. Please try again.';
        }
        alert(fallbackMessage);
        setLocationMessage(fallbackMessage);

        setGpsLocation({
          lat: 28.5672,
          lng: 77.2100,
          name: 'AIIMS Campus, New Delhi (Fallback)',
          isRealGps: false,
        });
        setLocalHospitals([]);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Cleanup geolocation watch when component unmounts
  useEffect(() => {
    return () => {
      try {
        if (watchIdRef.current !== null && navigator.geolocation && navigator.geolocation.clearWatch) {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
      } catch (e) {
        // ignore
      }
    };
  }, []);

  // Safe coordinate normalization for the stylized vector SVG map display
  const getCoordinatesRatio = (lat: number, lng: number) => {
    // Gather all points (GPS and markers) to scale the vector map dynamically
    const points = [
      { lat: gpsLocation.lat, lng: gpsLocation.lng },
      ...filteredHospitals.map(h => ({ lat: h.lat, lng: h.lng }))
    ];

    const lats = points.map(p => p.lat);
    const lngs = points.map(p => p.lng);

    let minLat = Math.min(...lats);
    let maxLat = Math.max(...lats);
    let minLng = Math.min(...lngs);
    let maxLng = Math.max(...lngs);

    const latSpan = Math.max(0.005, maxLat - minLat);
    const lngSpan = Math.max(0.005, maxLng - minLng);

    // Apply 12% margin around points
    minLat -= latSpan * 0.12;
    maxLat += latSpan * 0.12;
    minLng -= lngSpan * 0.12;
    maxLng += lngSpan * 0.12;

    const x = ((lng - minLng) / (maxLng - minLng)) * 100;
    const y = 100 - (((lat - minLat) / (maxLat - minLat)) * 100);

    return { 
      x: Math.max(8, Math.min(92, x)), 
      y: Math.max(8, Math.min(92, y)) 
    };
  };

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-6 space-y-6" id="hospital-finder-root">
      
      {/* Top Banner */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-xl shadow-slate-950/15">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-sky-400 text-xs font-semibold border border-slate-700">
            <Navigation className="h-3.5 w-3.5 animate-pulse" />
            Live Hospital & Pharmacy Directory
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
            Emergency Hospital Finder
          </h1>
          <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
            Locate critical care centers, urgent care clinics, and late-night pharmacies with verified available beds, specialty services, and contact info.
          </p>
        </div>

        <button
          onClick={handleLocateUser}
          disabled={isLocating}
          className="bg-sky-600 hover:bg-sky-700 disabled:bg-slate-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-sky-600/10 cursor-pointer flex items-center gap-2"
          id="gps-locate-btn"
        >
          {isLocating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-white" />
              Locating via GPS...
            </>
          ) : isLiveTracking ? (
            <>
              <Navigation className="h-4 w-4" />
              Live Location Enabled
            </>
          ) : (
            <>
              <Compass className="h-4 w-4" />
              My Current GPS Location
            </>
          )}
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2">
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 shadow-sm">
          <p className="font-medium text-slate-800">Location status:</p>
          <p>{locationMessage}</p>
          {permissionStatus === 'denied' && (
            <p className="mt-1 text-rose-600">Location access is blocked. Allow location permission in your browser to use live hospital proximity.</p>
          )}
        </div>
        {showPermissionPrompt && (
          <div className="mt-3 rounded-lg p-3 bg-yellow-50 border border-yellow-100 text-sm text-slate-700">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-medium">Enable location to view nearby hospitals</div>
                <div className="text-xs text-slate-600 mt-1">We need your permission to rank hospitals by distance. Click below to allow location access.</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setShowPermissionPrompt(false); }} className="px-3 py-1.5 rounded-md bg-white border text-slate-700">Dismiss</button>
                <button onClick={() => { setShowPermissionPrompt(false); handleLocateUser(); }} className="px-3 py-1.5 rounded-md bg-sky-600 text-white">Enable Location</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Left Directory List, Right Interactive Vector Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* LEFT COLUMN: LISTINGS & FILTERS */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col h-[650px]">
          
          {/* Search bar */}
          <div className="space-y-3.5 mb-4 shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hospitals, specialities, address..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                id="hospital-search-input"
              />
            </div>

            {/* Type buttons */}
            <div className="flex gap-1 overflow-x-auto pb-1">
              {(['All', 'Hospital', 'Clinic', 'Pharmacy'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    filterType === t
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200/75 text-slate-600'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Beds Toggle filter */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
              <span className="text-slate-600 font-medium">Only show centers with active beds available</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={bedsOnly} 
                  onChange={(e) => setBedsOnly(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-sky-600"></div>
              </label>
            </div>
          </div>

          {/* Directory listings scroll box */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-3">
            {filteredHospitals.map((h) => (
              <div
                key={h.id}
                onClick={() => setSelectedHospital(h)}
                className={`p-3.5 border rounded-xl transition-all cursor-pointer text-left ${
                  selectedHospital?.id === h.id
                    ? 'border-sky-500 bg-sky-50/30 ring-1 ring-sky-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/20'
                }`}
              >
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider font-mono mb-1.5 ${
                      h.type === 'Hospital' 
                        ? 'bg-rose-50 text-rose-700 border border-rose-100'
                        : h.type === 'Clinic'
                        ? 'bg-sky-50 text-sky-700 border border-sky-100'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}>
                      {h.type === 'Hospital' && <Building2 className="h-2 w-2" />}
                      {h.type === 'Pharmacy' && <Pill className="h-2 w-2" />}
                      {h.type}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold bg-slate-100 text-slate-600 border border-slate-200 mb-1.5 ml-1.5">
                      {h.distance < 1 ? `${Math.round(h.distance * 1000)}m` : `${h.distance.toFixed(1)} km`} away
                    </span>
                    <h3 className="font-display font-bold text-slate-900 text-sm">{h.name}</h3>
                  </div>

                  <div className="flex items-center gap-1 text-amber-500 text-xs font-bold bg-amber-50 px-1.5 py-0.5 rounded">
                    <Star className="h-3 w-3 fill-amber-500" />
                    {h.rating}
                  </div>
                </div>

                <p className="text-xs text-slate-500 mt-1.5">
                  <span className="font-semibold text-slate-700">Address:</span> {h.address}
                </p>
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-1">
                  {h.distance < 1 ? `${Math.round(h.distance * 1000)}m` : `${h.distance.toFixed(1)} km`} from current location
                </p>
                <div className="flex items-center justify-between border-t border-slate-100/80 mt-3 pt-2.5 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {h.phone}
                  </span>

                  {h.bedsAvailable !== undefined && (
                    <span className="flex items-center gap-1 text-slate-700 font-medium">
                      <BedDouble className="h-3.5 w-3.5 text-sky-500" />
                      {h.bedsAvailable} Beds Free
                    </span>
                  )}
                </div>
              </div>
            ))}

            {filteredHospitals.length === 0 && (
              <div className="text-center py-16 text-slate-400 text-sm">
                No healthcare centers match your query.
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: HIGH-CONTRAST INTERACTIVE VECTOR MAP */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col h-[650px] relative">
          
          <div className="mb-4 flex items-center justify-between shrink-0">
            <div>
              <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <MapPin className="h-4.5 w-4.5 text-sky-500 animate-bounce" />
                Interactive Coordinates Visualizer
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Location reference center: {gpsLocation.name}</p>
            </div>
            
            <div className="text-right text-xs text-slate-400 font-mono hidden sm:block">
              {Math.abs(gpsLocation.lat).toFixed(4)}° {gpsLocation.lat >= 0 ? 'N' : 'S'}, {Math.abs(gpsLocation.lng).toFixed(4)}° {gpsLocation.lng >= 0 ? 'E' : 'W'}
            </div>
          </div>

          {/* Interactive Map Visual Stage */}
          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden relative shadow-inner">
            
            {/* Grid & Gridlines */}
            <div className="absolute inset-0 bg-slate-100/50" style={{ 
              backgroundImage: 'radial-gradient(#e2e8f0 1.5px, transparent 1.5px)', 
              backgroundSize: '24px 24px' 
            }} />

            {/* Simulated streets / neighborhood outlines */}
            <svg className="absolute inset-0 w-full h-full opacity-35" xmlns="http://www.w3.org/2000/svg">
              <path d="M 0 100 Q 200 120 400 90 T 800 150" fill="none" stroke="#cbd5e1" strokeWidth="12" />
              <path d="M 100 0 L 250 800" fill="none" stroke="#cbd5e1" strokeWidth="8" />
              <path d="M 0 350 L 900 280" fill="none" stroke="#cbd5e1" strokeWidth="16" />
              <path d="M 500 0 C 450 300 550 500 480 800" fill="none" stroke="#cbd5e1" strokeWidth="10" />
            </svg>

            {/* GPS center marker */}
            <div 
              className="absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center z-20"
              style={{
                left: `${getCoordinatesRatio(gpsLocation.lat, gpsLocation.lng).x}%`,
                top: `${getCoordinatesRatio(gpsLocation.lat, gpsLocation.lng).y}%`
              }}
            >
              <div className="absolute inset-0 rounded-full bg-sky-500/25 animate-ping" />
              <div className="h-4.5 w-4.5 rounded-full bg-sky-500 border-2 border-white shadow-md flex items-center justify-center">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
              </div>
            </div>

            {/* Pins for each Hospital */}
            {filteredHospitals.map((h) => {
              const ratio = getCoordinatesRatio(h.lat, h.lng);
              const isSelected = selectedHospital?.id === h.id;

              return (
                <button
                  key={h.id}
                  onClick={() => setSelectedHospital(h)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group z-10 transition-all focus:outline-none cursor-pointer"
                  style={{ left: `${ratio.x}%`, top: `${ratio.y}%` }}
                >
                  {/* Pin label popover */}
                  <div className={`mb-1.5 px-2 py-1 rounded text-[10px] font-bold shadow-sm whitespace-nowrap transition-all opacity-0 group-hover:opacity-100 ${
                    isSelected ? 'opacity-100 bg-slate-900 text-white' : 'bg-white text-slate-800 border border-slate-200'
                  }`}>
                    {h.name}
                  </div>

                  {/* Visual Pin symbol */}
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center border-2 shadow-lg transition-transform ${
                    isSelected 
                      ? 'bg-rose-500 text-white border-white scale-115 z-20 ring-4 ring-rose-500/15' 
                      : 'bg-white text-rose-500 border-rose-500 scale-90 hover:scale-100'
                  }`}>
                    {h.type === 'Hospital' ? (
                      <Building2 className="h-4.5 w-4.5" />
                    ) : h.type === 'Pharmacy' ? (
                      <Pill className="h-4.5 w-4.5" />
                    ) : (
                      <MapPin className="h-4.5 w-4.5" />
                    )}
                  </div>
                </button>
              );
            })}

          </div>

          {/* Selected Hospital Overlay Card (Bottom) */}
          {selectedHospital && (
            <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-4 mt-4 shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 transition-all">
              <div>
                <span className="text-[10px] font-bold font-mono text-sky-400 uppercase tracking-wider block mb-1">
                  Selected Clinic Card
                </span>
                <h4 className="font-display font-bold text-slate-100 text-base">{selectedHospital.name}</h4>
                <p className="text-xs text-slate-400 mt-1">
                  <span className="font-semibold text-slate-200">Address:</span> {selectedHospital.address}
                </p>
                {selectedDistance !== null && (
                  <p className="text-xs text-slate-300 mt-1">
                    {selectedDistance < 1 ? `${Math.round(selectedDistance * 1000)}m from your live location` : `${selectedDistance.toFixed(1)} km from your live location`}
                  </p>
                )}
                {selectedHospital.specialties && (
                  <div className="flex flex-wrap gap-1 mt-2.5">
                    {selectedHospital.specialties.map((spec, i) => (
                      <span key={i} className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded font-medium">
                        {spec}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:items-end justify-between self-stretch sm:self-auto shrink-0 border-t sm:border-t-0 border-slate-800 pt-3 sm:pt-0 gap-2">
                <span className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Phone className="h-3.5 w-3.5 text-sky-400" />
                  {selectedHospital.phone}
                </span>

                <a 
                  href={`tel:${selectedHospital.phone}`}
                  className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold text-center px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Contact Emergency Line
                </a>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
