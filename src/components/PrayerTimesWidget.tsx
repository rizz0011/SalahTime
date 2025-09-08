import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Clock, MapPin, Calendar, Search, Loader2, Navigation, CheckSquare, BookOpen } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import QiblaFinder from './QiblaFinder';
import PrayerTracker from './PrayerTracker';
import IslamicCalendar from './IslamicCalendar';


interface PrayerTime {
  name: string;
  time: string;
  arabic: string;
}

interface PrayerData {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

interface LocationData {
  city: string;
  country: string;
  state?: string;
}

const PrayerTimesWidget = () => {
  // Dialog state for manual search
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [prayerTimes, setPrayerTimes] = useState<PrayerData | null>(null);
  const [location, setLocation] = useState<LocationData>({ city: '', country: '' });
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [loading, setLoading] = useState(false);
  const [nextPrayer, setNextPrayer] = useState<{ name: string; time: string; timeLeft: string } | null>(null);
  const [userCoordinates, setUserCoordinates] = useState<{lat: number, lng: number} | null>(null);
  const [autoLocationEnabled, setAutoLocationEnabled] = useState(false);
  const { toast } = useToast();

  const prayerNames: PrayerTime[] = [
    { name: 'Fajr', time: '', arabic: 'الفجر' },
    { name: 'Sunrise', time: '', arabic: 'الشروق' },
    { name: 'Dhuhr', time: '', arabic: 'الظهر' },
    { name: 'Asr', time: '', arabic: 'العصر' },
    { name: 'Maghrib', time: '', arabic: 'المغرب' },
    { name: 'Isha', time: '', arabic: 'العشاء' },
  ];

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Calculate next prayer and time remaining
  useEffect(() => {
    if (prayerTimes) {
      const now = new Date();
      const today = now.toDateString();
      
      const prayers = [
        { name: 'Fajr', time: prayerTimes.fajr },
        { name: 'Dhuhr', time: prayerTimes.dhuhr },
        { name: 'Asr', time: prayerTimes.asr },
        { name: 'Maghrib', time: prayerTimes.maghrib },
        { name: 'Isha', time: prayerTimes.isha },
      ];

      let nextPrayerInfo = null;
      
      for (const prayer of prayers) {
        const prayerDate = new Date(`${today} ${prayer.time}`);
        if (prayerDate > now) {
          const timeDiff = prayerDate.getTime() - now.getTime();
          const hours = Math.floor(timeDiff / (1000 * 60 * 60));
          const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
          
          nextPrayerInfo = {
            name: prayer.name,
            time: prayer.time,
            timeLeft: `${hours}h ${minutes}m`
          };
          break;
        }
      }

      // If no prayer found for today, next is Fajr tomorrow
      if (!nextPrayerInfo) {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const fajrTomorrow = new Date(`${tomorrow.toDateString()} ${prayerTimes.fajr}`);
        const timeDiff = fajrTomorrow.getTime() - now.getTime();
        const hours = Math.floor(timeDiff / (1000 * 60 * 60));
        const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
        
        nextPrayerInfo = {
          name: 'Fajr',
          time: prayerTimes.fajr,
          timeLeft: `${hours}h ${minutes}m`
        };
      }

      setNextPrayer(nextPrayerInfo);
    }
  }, [prayerTimes, currentTime]);

  const enableAutoLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your browser doesn't support automatic location detection",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setUserCoordinates({ lat: latitude, lng: longitude });
        
        try {
          // Get location name from coordinates
          // Fetch prayer times and location info
          const response = await fetch(
            `https://api.aladhan.com/v1/timings?latitude=${latitude}&longitude=${longitude}&method=2`
          );
          let cityName = '';
          let countryName = '';
          let areaName = '';
          // Try to get city/country/area from reverse geocoding
          try {
            const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
            if (geoRes.ok) {
              const geoData = await geoRes.json();
              cityName = geoData.address.city || geoData.address.town || geoData.address.village || '';
              countryName = geoData.address.country || '';
              areaName = geoData.address.suburb || geoData.address.neighbourhood || geoData.address.state || '';
            }
          } catch (e) {
            // fallback: leave blank
          }
          if (response.ok) {
            const data = await response.json();
            if (data.code === 200 && data.data) {
              const timings = data.data.timings;
              setPrayerTimes({
                fajr: timings.Fajr,
                sunrise: timings.Sunrise,
                dhuhr: timings.Dhuhr,
                asr: timings.Asr,
                maghrib: timings.Maghrib,
                isha: timings.Isha,
              });
              setLocation({ city: cityName, country: countryName, state: areaName });
              setAutoLocationEnabled(true);
              toast({
                title: "Location detected! 📍",
                description: `Prayer times updated for ${areaName ? areaName + ', ' : ''}${cityName ? cityName + ', ' : ''}${countryName}`,
              });
            }
          }
        } catch (error) {
          console.error('Error fetching prayer times with coordinates:', error);
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        setLoading(false);
        toast({
          title: "Location access denied",
          description: "Please enable location services or enter your city manually",
          variant: "destructive",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const fetchPrayerTimes = async () => {
    if (!city.trim() || !country.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter both city and country",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Using Aladhan API for prayer times
      const locationQuery = state ? `${city},${state},${country}` : `${city},${country}`;
      const response = await fetch(
        `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=2`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch prayer times');
      }

      const data = await response.json();
      
      if (data.code === 200 && data.data) {
        const timings = data.data.timings;
        setPrayerTimes({
          fajr: timings.Fajr,
          sunrise: timings.Sunrise,
          dhuhr: timings.Dhuhr,
          asr: timings.Asr,
          maghrib: timings.Maghrib,
          isha: timings.Isha,
        });
        
        setLocation({ city, country, state });
        
        toast({
          title: "Prayer times updated",
          description: `Loaded times for ${city}, ${country}`,
        });
      } else {
        throw new Error('Invalid response from prayer times API');
      }
    } catch (error) {
      console.error('Error fetching prayer times:', error);
      toast({
        title: "Error",
        description: "Failed to fetch prayer times. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatTime12Hour = (time24: string): string => {
    const [hours, minutes] = time24.split(':');
    const hour24 = parseInt(hours);
    const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
    const ampm = hour24 >= 12 ? 'PM' : 'AM';
    return `${hour12}:${minutes} ${ampm}`;
  };

  const getCurrentTimeFormatted = (): string => {
    return currentTime.toLocaleTimeString('en-US', {
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const prayerTimesWithData = prayerNames.map(prayer => ({
    ...prayer,
    time: prayerTimes ? 
      (prayer.name === 'Fajr' ? prayerTimes.fajr :
       prayer.name === 'Sunrise' ? prayerTimes.sunrise :
       prayer.name === 'Dhuhr' ? prayerTimes.dhuhr :
       prayer.name === 'Asr' ? prayerTimes.asr :
       prayer.name === 'Maghrib' ? prayerTimes.maghrib :
       prayerTimes.isha) : '--:--'
  }));

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0a183d] via-[#1a2747] to-background">
      {/* Hero Section */}
      <div className="relative py-20 px-4 flex flex-col items-center justify-center">
        <div className="absolute inset-0 islamic-pattern opacity-20 pointer-events-none"></div>
        <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-6 py-2 bg-primary/10 rounded-full mb-8 animate-fade-in shadow-lg">
            <Clock className="h-5 w-5 text-primary" />
            <span className="text-white font-medium">Prayer Times Tracker</span>
          </div>

          {/* Analog Clock */}
          <div className="relative flex items-center justify-center mb-6">
            <svg width="180" height="180" viewBox="0 0 180 180" className="drop-shadow-xl">
              <defs>
                <radialGradient id="clock-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.2" />
                </radialGradient>
              </defs>
              <circle cx="90" cy="90" r="80" fill="url(#clock-glow)" />
              <circle cx="90" cy="90" r="70" fill="#101c3a" stroke="#2563eb" strokeWidth="2" />
              {/* Hour marks */}
              {[...Array(12)].map((_, i) => {
                const angle = (i * 30) * Math.PI / 180;
                const x1 = 90 + 60 * Math.sin(angle);
                const y1 = 90 - 60 * Math.cos(angle);
                const x2 = 90 + 68 * Math.sin(angle);
                const y2 = 90 - 68 * Math.cos(angle);
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2563eb" strokeWidth="2" />;
              })}
              {/* Hour hand */}
              <line
                x1="90" y1="90"
                x2={90 + 35 * Math.sin((currentTime.getHours() % 12 + currentTime.getMinutes() / 60) * 30 * Math.PI / 180)}
                y2={90 - 35 * Math.cos((currentTime.getHours() % 12 + currentTime.getMinutes() / 60) * 30 * Math.PI / 180)}
                stroke="#fff" strokeWidth="5" strokeLinecap="round"
              />
              {/* Minute hand */}
              <line
                x1="90" y1="90"
                x2={90 + 55 * Math.sin((currentTime.getMinutes() + currentTime.getSeconds() / 60) * 6 * Math.PI / 180)}
                y2={90 - 55 * Math.cos((currentTime.getMinutes() + currentTime.getSeconds() / 60) * 6 * Math.PI / 180)}
                stroke="#60a5fa" strokeWidth="3" strokeLinecap="round"
              />
              {/* Second hand */}
              <line
                x1="90" y1="90"
                x2={90 + 60 * Math.sin(currentTime.getSeconds() * 6 * Math.PI / 180)}
                y2={90 - 60 * Math.cos(currentTime.getSeconds() * 6 * Math.PI / 180)}
                stroke="#facc15" strokeWidth="2" strokeLinecap="round"
              />
              <circle cx="90" cy="90" r="6" fill="#2563eb" stroke="#fff" strokeWidth="2" />
            </svg>
          </div>

          {/* Digital Time */}
          {/* <div className="text-4xl md:text-5xl font-mono font-bold text-white mb-2 animate-scale-in drop-shadow-lg">
            {getCurrentTimeFormatted()}
          </div> */}
          <div className="text-lg md:text-xl text-white mb-6 animate-fade-in">Never miss Namaz – Prayer is the key to Paradise.</div>

          {nextPrayer && (
            <Card className="prayer-card animate-fade-in shadow-xl bg-white/90 border-2 border-primary/20 rounded-2xl px-8 py-5 flex flex-col items-center max-w-sm mx-auto">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-muted-foreground text-base">Next prayer:</span>
                <span className="font-semibold text-primary text-lg">{nextPrayer.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-base">in</span>
                <span className="font-bold text-secondary text-xl">{nextPrayer.timeLeft}</span>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Location Search */}
      <div className="max-w-2xl mx-auto px-4 mb-12 flex flex-col items-center gap-4 animate-scale-in">
        <Button
          onClick={enableAutoLocation}
          disabled={loading || autoLocationEnabled}
          variant="outline"
          className="gradient-primary text-white border-0 hover:opacity-90 w-full max-w-xs"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Detecting...
            </>
          ) : autoLocationEnabled ? (
            <>
              <Navigation className="mr-2 h-4 w-4" />
              Location Enabled
            </>
          ) : (
            <>
              <Navigation className="mr-2 h-4 w-4" />
              Auto-Detect Location
            </>
          )}
        </Button>
        <Button
          onClick={() => setManualDialogOpen(true)}
          className="gradient-accent text-white border-0 hover:opacity-90 w-full max-w-xs"
        >
          <Search className="mr-2 h-4 w-4" />
          Manual Search
        </Button>
        <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
          <DialogContent className="max-w-md w-full p-0 bg-transparent border-0 shadow-none">
            <Card className="p-6 mx-2 sm:mx-6">
              <DialogHeader>
                <DialogTitle>Manual Location Search</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-2">
                <Input
                  placeholder="Enter city name"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="bg-background/50"
                />
                <Input
                  placeholder="Enter country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="bg-background/50"
                />
                <Input
                  placeholder="State/Province (optional)"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="bg-background/50"
                />
              </div>
              <DialogFooter>
                <Button
                  onClick={() => {
                    fetchPrayerTimes();
                    setManualDialogOpen(false);
                  }}
                  disabled={loading || (!city.trim() || !country.trim())}
                  className="gradient-accent text-white border-0 hover:opacity-90 w-full"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    <>Apply</>
                  )}
                </Button>
                <DialogClose asChild>
                  <Button variant="ghost" className="w-full">Cancel</Button>
                </DialogClose>
              </DialogFooter>
            </Card>
          </DialogContent>
        </Dialog>
      </div>


      {/* Prayer Times Display */}
      {prayerTimes && (
        <div className="max-w-6xl mx-auto px-4 pb-20">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2 text-white">Today's Prayer Times</h2>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-white">
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {location.state ? <span className="font-semibold text-primary">{location.state}</span> : null}
                {location.state && (location.city || location.country) ? ', ' : ''}
                {location.city}
                {location.city && location.country ? ', ' : ''}
                {location.country}
              </span>
              <span className="flex items-center gap-1 ml-0 sm:ml-4">
                <Calendar className="h-4 w-4" />
                {currentTime.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {prayerTimesWithData.map((prayer, index) => (
              <Card 
                key={prayer.name}
                className={`prayer-card p-6 text-center hover:shadow-prayer transition-all duration-300 animate-fade-in ${
                  nextPrayer?.name === prayer.name ? 'animate-prayer-glow border-primary/20' : ''
                }`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="mb-3">
                  <h3 className="text-lg font-semibold text-foreground">{prayer.name}</h3>
                  <p className="text-sm text-muted-foreground font-arabic">{prayer.arabic}</p>
                </div>
                <div className="prayer-time">
                  {prayer.time !== '--:--' ? formatTime12Hour(prayer.time) : '--:--'}
                </div>
                {nextPrayer?.name === prayer.name && (
                  <div className="mt-2 px-3 py-1 bg-primary/10 rounded-full text-xs text-primary font-medium">
                    Next Prayer
                  </div>
                )}
              </Card>
            ))}
          </div>

          {/* Additional Features Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-8 mt-10">
            <QiblaFinder 
           
            />
            <PrayerTracker />
            <IslamicCalendar />
          </div>
        </div>
      )}
    </div>
  );
};

export default PrayerTimesWidget;