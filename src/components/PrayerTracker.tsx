import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Circle, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface PrayerStatus {
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
}

const PrayerTracker = () => {
  const [prayerStatus, setPrayerStatus] = useState<PrayerStatus>({
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  });
  const { toast } = useToast();

  const prayers = [
    { key: 'fajr' as keyof PrayerStatus, name: 'Fajr', arabic: 'الفجر' },
    { key: 'dhuhr' as keyof PrayerStatus, name: 'Dhuhr', arabic: 'الظهر' },
    { key: 'asr' as keyof PrayerStatus, name: 'Asr', arabic: 'العصر' },
    { key: 'maghrib' as keyof PrayerStatus, name: 'Maghrib', arabic: 'المغرب' },
    { key: 'isha' as keyof PrayerStatus, name: 'Isha', arabic: 'العشاء' },
  ];

  // Load prayer status from localStorage
  useEffect(() => {
    const today = new Date().toDateString();
    const savedStatus = localStorage.getItem(`prayerStatus_${today}`);
    if (savedStatus) {
      setPrayerStatus(JSON.parse(savedStatus));
    }
  }, []);

  // Save prayer status to localStorage
  const savePrayerStatus = (newStatus: PrayerStatus) => {
    const today = new Date().toDateString();
    localStorage.setItem(`prayerStatus_${today}`, JSON.stringify(newStatus));
    setPrayerStatus(newStatus);
  };

  const togglePrayer = (prayerKey: keyof PrayerStatus) => {
    const newStatus = {
      ...prayerStatus,
      [prayerKey]: !prayerStatus[prayerKey],
    };
    savePrayerStatus(newStatus);

    const prayerName = prayers.find(p => p.key === prayerKey)?.name;
    toast({
      title: newStatus[prayerKey] ? "Prayer completed! 🤲" : "Prayer unmarked",
      description: `${prayerName} ${newStatus[prayerKey] ? 'marked as completed' : 'unmarked'}`,
    });
  };

  const resetAll = () => {
    const resetStatus = {
      fajr: false,
      dhuhr: false,
      asr: false,
      maghrib: false,
      isha: false,
    };
    savePrayerStatus(resetStatus);
    toast({
      title: "Tracker reset",
      description: "All prayers unmarked for today",
    });
  };

  const completedCount = Object.values(prayerStatus).filter(Boolean).length;
  const completionPercentage = (completedCount / 5) * 100;

  return (
    <Card className="prayer-card p-6">
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold mb-2">Prayer Tracker</h3>
        <div className="relative w-24 h-24 mx-auto mb-4">
          {/* Progress circle */}
          <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="hsl(var(--border))"
              strokeWidth="8"
              fill="none"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="hsl(var(--primary))"
              strokeWidth="8"
              fill="none"
              strokeDasharray={`${2 * Math.PI * 40}`}
              strokeDashoffset={`${2 * Math.PI * 40 * (1 - completionPercentage / 100)}`}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold text-primary">{completedCount}/5</span>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Today's Progress: {Math.round(completionPercentage)}%
        </p>
      </div>

      <div className="space-y-3 mb-6">
        {prayers.map((prayer) => (
          <div
            key={prayer.key}
            className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
            onClick={() => togglePrayer(prayer.key)}
          >
            <div className="flex items-center gap-3">
              {prayerStatus[prayer.key] ? (
                <CheckCircle className="h-6 w-6 text-primary" />
              ) : (
                <Circle className="h-6 w-6 text-muted-foreground" />
              )}
              <div>
                <span className={`font-medium ${prayerStatus[prayer.key] ? 'text-primary' : 'text-foreground'}`}>
                  {prayer.name}
                </span>
                <span className="text-sm text-muted-foreground ml-2">{prayer.arabic}</span>
              </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-medium ${
              prayerStatus[prayer.key] 
                ? 'bg-primary/10 text-primary' 
                : 'bg-muted text-muted-foreground'
            }`}>
              {prayerStatus[prayer.key] ? 'Completed' : 'Pending'}
            </div>
          </div>
        ))}
      </div>

      <Button
        variant="outline"
        onClick={resetAll}
        className="w-full"
        disabled={completedCount === 0}
      >
        <RotateCcw className="mr-2 h-4 w-4" />
        Reset Today's Tracker
      </Button>
    </Card>
  );
};

export default PrayerTracker;