import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
          const response = await fetch(
            `https://api.aladhan.com/v1/timings?latitude=${latitude}&longitude=${longitude}&method=2`
          );
          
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
              
              setAutoLocationEnabled(true);
              toast({
                title: "Location detected! 📍",
                description: "Prayer times updated for your current location",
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
    <div className="min-h-screen bg-gradient-to-b from-accent/20 via-background to-background">
      {/* Hero Section */}
      <div className="relative py-20 px-4">
        <div className="absolute inset-0 islamic-pattern opacity-30"></div>
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-6 py-2 bg-primary/10 rounded-full mb-8 animate-fade-in">
            <Clock className="h-5 w-5 text-primary" />
            <span className="text-primary font-medium">Prayer Times Tracker</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold mb-4 animate-fade-in">
            <span className="bg-gradient-to-r from-primary via-primary-light to-secondary bg-clip-text text-transparent">
              Time for Salah
            </span>
          </h1>
          
          <div className="hero-time mb-2 animate-scale-in">
            {getCurrentTimeFormatted()}
          </div>
          
          {nextPrayer && (
            <div className="inline-flex items-center gap-2 px-6 py-3 prayer-card animate-fade-in">
              <span className="text-muted-foreground">Next prayer:</span>
              <span className="font-semibold text-primary">{nextPrayer.name}</span>
              <span className="text-muted-foreground">in</span>
              <span className="font-bold text-secondary">{nextPrayer.timeLeft}</span>
            </div>
          )}
        </div>
      </div>

      {/* Location Search */}
      <div className="max-w-2xl mx-auto px-4 mb-12">
        <Card className="prayer-card p-6 animate-scale-in">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold">Set Your Location</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <Input
              placeholder="Enter city name"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bg-background/50"
              disabled={autoLocationEnabled}
            />
            <Input
              placeholder="Enter country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="bg-background/50"
              disabled={autoLocationEnabled}
            />
            <Input
              placeholder="State/Province (optional)"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="bg-background/50"
              disabled={autoLocationEnabled}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button 
              onClick={enableAutoLocation}
              disabled={loading || autoLocationEnabled}
              variant="outline"
              className="gradient-primary text-white border-0 hover:opacity-90"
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
              onClick={fetchPrayerTimes}
              disabled={loading || (!city.trim() || !country.trim())}
              className="gradient-accent text-white border-0 hover:opacity-90"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Search Manually
                </>
              )}
            </Button>
          </div>
        </Card>
      </div>

      {/* Prayer Times Display */}
      {prayerTimes && (
        <div className="max-w-6xl mx-auto px-4 pb-20">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">Today's Prayer Times</h2>
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{location.city}, {location.country}</span>
              <Calendar className="h-4 w-4 ml-4" />
              <span>{currentTime.toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}</span>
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
              latitude={userCoordinates?.lat} 
              longitude={userCoordinates?.lng} 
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