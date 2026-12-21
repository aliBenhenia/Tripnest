"use client";
import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search, MapPin, Plus, Heart, Calendar, Filter, Globe, Navigation, Menu, X, Clock, BookOpen, Wallet,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { destinations } from "@/lib/data";
import { hasSession, loginAddress, saves, type SavedPlace } from "@/lib/api";

type City = (typeof destinations)[number];
const DEFAULT_IMAGE = "/placeholder.svg";
const cities = destinations;
const countries = [...new Set(cities.map((city) => city.country))];
const saveId = (city: City) => `city-${city.slug}`;
const openMap = (city: City) =>
  window.open(`https://www.google.com/maps?q=${city.lat},${city.lon}`, "_blank", "noopener");

/** The time there now. Filled in by the browser, so the page itself stays static. */
function LocalTime({ timezone }: { timezone: string }) {
  const [now, setNow] = useState("");
  useEffect(() => {
    const show = () =>
      setNow(new Date().toLocaleTimeString("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit" }));
    show();
    const timer = setInterval(show, 10000);
    return () => clearInterval(timer);
  }, [timezone]);
  return <>{now || "..."}</>;
}

export default function ExplorePage() {
  const router = useRouter();
  const [activeCityId, setActiveCityId] = useState(cities[0].id);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRegion, setFilterRegion] = useState("all");
  const [saved, setSaved] = useState<SavedPlace[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (hasSession()) saves.list().then(setSaved).catch(() => {});
  }, []);

  const savedCity = (city: City) => saved.find((item) => item.activityId === saveId(city));

  const filteredCities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return cities.filter(
      (city) =>
        (filterRegion === "all" || city.country === filterRegion) &&
        [city.name, city.country, city.description, ...city.attractions].join(" ").toLowerCase().includes(q),
    );
  }, [searchTerm, filterRegion]);

  const activeCity = cities.find((city) => city.id === activeCityId) || cities[0];

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (!e.currentTarget.src.endsWith(DEFAULT_IMAGE)) e.currentTarget.src = DEFAULT_IMAGE;
  };

  const toggleFavorite = async (city: City) => {
    if (!hasSession()) {
      toast.error("Please log in to save cities");
      router.push(loginAddress());
      return;
    }
    const existing = savedCity(city);
    try {
      if (existing) {
        await saves.remove(existing._id);
        setSaved((items) => items.filter((item) => item._id !== existing._id));
        toast.success(`${city.name} removed from your saved places`);
      } else {
        const item = await saves.add({
          activityId: saveId(city), name: city.name, description: city.description,
          imageUrl: city.imageUrl, type: "City", latitude: city.lat, longitude: city.lon,
        });
        setSaved((items) => [item, ...items]);
        toast.success(`${city.name} saved`);
      }
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const addToTrip = (city: City) => router.push(`/planner?new=1&destination=${encodeURIComponent(city.name)}`);

  const heart = (city: City, className: string, size: number) => (
    <button
      type="button"
      aria-label={savedCity(city) ? `Remove ${city.name} from saved places` : `Save ${city.name}`}
      aria-pressed={!!savedCity(city)}
      className={className}
      onClick={(e) => {
        e.stopPropagation();
        toggleFavorite(city);
      }}
    >
      <Heart size={size} className={savedCity(city) ? "text-red-500 fill-current" : "text-gray-500"} />
    </button>
  );

  const renderCityCard = (city: City) => (
    <div
      key={city.id}
      onClick={() => setActiveCityId(city.id)}
      className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-300 mb-3 ${
        activeCity.id === city.id ? "border-blue-500 bg-blue-50 shadow-md" : "border-gray-200 hover:border-blue-300 hover:bg-blue-50"
      }`}
    >
      <div className="flex gap-4">
        <div className="relative flex-shrink-0">
          <img src={city.imageUrl} alt={city.name} onError={handleImageError} className="w-16 h-16 rounded-lg object-cover" loading="lazy" />
          {heart(city, "absolute -top-2 -right-2 bg-white rounded-full p-1.5 shadow-md", 16)}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-gray-900 truncate">{city.name}</h3>
          <p className="text-sm text-gray-600 truncate">{city.description}</p>
          <p className="flex items-center mt-1 text-xs text-gray-500"><MapPin size={12} className="mr-1" />{city.country}</p>
        </div>
        <button
          type="button"
          aria-label={`Plan a trip to ${city.name}`}
          onClick={(e) => {
            e.stopPropagation();
            addToTrip(city);
          }}
          className="p-2 h-fit bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 md:top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-xl mr-3 shadow-lg">
                <Globe size={24} />
              </div>
              <h1 className="text-xl font-bold text-gray-900 hidden sm:block">City Explorer</h1>
              <h1 className="text-xl font-bold text-gray-900 sm:hidden">Explorer</h1>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search cities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64 bg-white/70"
                />
              </div>
            </div>
            <button 
              aria-label="Search"
              className="md:hidden p-2 text-gray-600"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-gray-200 bg-white/90 backdrop-blur-sm"
            >
              <div className="px-4 py-3 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search cities..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full bg-white/70"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Panel - Search and List */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:w-1/3 flex flex-col gap-4"
          >
            {/* Filters */}
            <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                  <Filter className="mr-2" size={20} />
                  Filters
                </h2>
                <span className="text-sm text-gray-500">{filteredCities.length} cities</span>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                  <div className="flex flex-wrap gap-2">
                    <button 
                      onClick={() => setFilterRegion("all")}
                      className={`px-3 py-1 rounded-full text-sm ${
                        filterRegion === "all" 
                          ? "bg-blue-500 text-white" 
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      All countries
                    </button>
                    {countries.map(country => (
                      <button 
                        key={country}
                        onClick={() => setFilterRegion(country)}
                        className={`px-3 py-1 rounded-full text-sm ${
                          filterRegion === country 
                            ? "bg-blue-500 text-white" 
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        {country}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            {/* Cities List */}
            <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200 p-4 flex-1 overflow-hidden">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-800">
                  {filteredCities.length} Cities Found
                </h2>
                <div className="flex items-center text-sm text-gray-500">
                  <Heart className="text-red-500 mr-1" size={16} />
                  <span>Saved: {cities.filter(savedCity).length}</span>
                </div>
              </div>
              <div className="overflow-y-auto max-h-[600px] pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                <AnimatePresence>
                  {filteredCities.length === 0 ? (
                    <div className="text-center py-8">
                      <MapPin className="mx-auto text-gray-400 mb-2" size={48} />
                      <p className="text-gray-600">No cities match your search criteria</p>
                    </div>
                  ) : (
                    filteredCities.map(renderCityCard)
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
          {/* Right Panel - Map and Details */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:w-2/3 flex flex-col gap-6"
          >
            {/* Map Container */}
            <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="h-96 md:h-[500px] relative">
                <iframe
                  title={`Map of ${activeCity.name}`}
                  src={`https://www.google.com/maps?q=${activeCity.lat},${activeCity.lon}&z=12&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  allowFullScreen
                />
              </div>
            </div>
            <div className="bg-white/70 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="md:w-1/3 relative">
                  <img src={activeCity.imageUrl} alt={activeCity.name} onError={handleImageError} className="w-full h-48 object-cover rounded-lg shadow-md" />
                  {heart(activeCity, "absolute top-3 right-3 bg-white p-2 rounded-full shadow", 18)}
                </div>
                <div className="md:w-2/3">
                  <h2 className="text-2xl font-bold text-gray-900">{activeCity.name}</h2>
                  <p className="flex items-center mt-1 text-gray-600"><MapPin className="text-blue-500 mr-1" size={16} />{activeCity.country}</p>
                  <p className="mt-3 text-gray-700">{activeCity.description}</p>
                  <h3 className="font-semibold text-gray-800 mt-4 mb-2">Top sights</h3>
                  <div className="flex flex-wrap gap-2">
                    {activeCity.attractions.map((sight) => (
                      <span key={sight} className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm">{sight}</span>
                    ))}
                  </div>
                  <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: "Best time", value: activeCity.bestTime, Icon: Calendar },
                      { label: "Local time", value: <LocalTime timezone={activeCity.timezone} />, Icon: Clock },
                      { label: "Currency", value: activeCity.currency, Icon: Wallet },
                      { label: "Language", value: activeCity.language, Icon: BookOpen },
                    ].map(({ label, value, Icon }) => (
                      <div key={label} className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <Icon className="text-gray-500 mr-3 shrink-0" size={20} />
                        <div>
                          <dt className="text-sm font-medium">{label}</dt>
                          <dd className="text-gray-600">{value}</dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                  <div className="flex flex-wrap gap-3 mt-6">
                    <Link href={`/city/${activeCity.slug}`} className="flex-1 min-w-[140px] text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">See places</Link>
                    <button onClick={() => addToTrip(activeCity)} className="flex-1 min-w-[140px] flex items-center justify-center px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600">
                      <Plus className="mr-2" size={18} /> Plan a trip
                    </button>
                    <button onClick={() => openMap(activeCity)} className="flex-1 min-w-[140px] flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">
                      <Navigation className="mr-2" size={18} /> Open map
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
