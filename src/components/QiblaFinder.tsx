import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Compass, MapPin, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface QiblaFinderProps {
  latitude?: number;
  longitude?: number;
}

const QiblaFinder = ({ latitude, longitude }: QiblaFinderProps) => {
  const [qiblaDirection, setQiblaDirection] = useState<number | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Kaaba coordinates
  const KAABA_LAT = 21.4225;
  const KAABA_LNG = 39.8262;

  const calculateQiblaDirection = (lat: number, lng: number): number => {
    const φ1 = (lat * Math.PI) / 180;
    const φ2 = (KAABA_LAT * Math.PI) / 180;
    const Δλ = ((KAABA_LNG - lng) * Math.PI) / 180;

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

    let θ = Math.atan2(y, x);
    θ = (θ * 180) / Math.PI;
    θ = (θ + 360) % 360;

    return θ;
  };

  const findQibla = async () => {
    if (latitude && longitude) {
      const direction = calculateQiblaDirection(latitude, longitude);
      setQiblaDirection(direction);
      return;
    }

    setLoading(true);
    try {
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this browser');
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude: lat, longitude: lng } = position.coords;
          const direction = calculateQiblaDirection(lat, lng);
          setQiblaDirection(direction);
          setLoading(false);
          
          toast({
            title: "Qibla direction found",
            description: `Direction: ${Math.round(direction)}° from North`,
          });
        },
        (error) => {
          setLoading(false);
          toast({
            title: "Location access denied",
            description: "Please enable location services to find Qibla direction",
            variant: "destructive",
          });
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } catch (error) {
      setLoading(false);
      toast({
        title: "Error",
        description: "Unable to access location services",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    // Try to get device orientation
    const handleOrientationChange = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null) {
        setDeviceHeading(event.alpha);
      }
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientationChange);
      return () => window.removeEventListener('deviceorientation', handleOrientationChange);
    }
  }, []);

  const getQiblaIndicatorRotation = (): number => {
    if (qiblaDirection === null) return 0;
    return qiblaDirection - deviceHeading;
  };

  return (
    <Card className="prayer-card p-6 text-center">
      <div className="flex items-center justify-center gap-2 mb-4">
        <Compass className="h-6 w-6 text-primary" />
        <h3 className="text-xl font-semibold">Qibla Direction</h3>
      </div>

      <div className="relative w-48 h-48 mx-auto mb-6">
        {/* Compass Circle */}
        <div className="absolute inset-0 border-4 border-border rounded-full">
          {/* Compass directions */}
          <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-sm font-bold">N</div>
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-sm font-bold">E</div>
          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-sm font-bold">S</div>
          <div className="absolute left-2 top-1/2 transform -translate-y-1/2 text-sm font-bold">W</div>
        </div>

        {/* Qibla Arrow */}
        {qiblaDirection !== null && (
          <div 
            className="absolute inset-0 flex items-center justify-center transition-transform duration-300"
            style={{ transform: `rotate(${getQiblaIndicatorRotation()}deg)` }}
          >
            <div className="w-1 h-20 bg-gradient-to-t from-secondary to-primary rounded-full"></div>
            <div className="absolute top-4 w-0 h-0 border-l-4 border-r-4 border-b-8 border-l-transparent border-r-transparent border-b-primary"></div>
          </div>
        )}

        {/* Center dot */}
        <div className="absolute top-1/2 left-1/2 w-3 h-3 bg-primary rounded-full transform -translate-x-1/2 -translate-y-1/2"></div>
      </div>

      {qiblaDirection !== null && (
        <div className="mb-4">
          <p className="text-lg font-semibold text-primary">
            {Math.round(qiblaDirection)}° from North
          </p>
          <p className="text-sm text-muted-foreground">
            Point your device in this direction for Qibla
          </p>
        </div>
      )}

      <Button 
        onClick={findQibla}
        disabled={loading}
        variant="outline"
        className="gradient-primary text-white border-0 hover:opacity-90"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Finding Direction...
          </>
        ) : (
          <>
            <MapPin className="mr-2 h-4 w-4" />
            Find Qibla Direction
          </>
        )}
      </Button>
    </Card>
  );
};

export default QiblaFinder;