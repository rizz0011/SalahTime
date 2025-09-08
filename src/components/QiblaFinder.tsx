
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Compass } from 'lucide-react';
const QiblaFinder = () => (
  <Card className="flex flex-col items-center justify-center min-h-[200px] p-8">
    <Compass className="h-16 w-16 text-primary mb-4" />
    <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
      <Button
        asChild
        size="lg"
        className="gradient-primary text-white px-8 py-4 text-lg font-bold rounded-full shadow-lg hover:opacity-90 transition"
      >
        <a
          href="https://qiblafinder.withgoogle.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Find Qibla Direction
        </a>
      </Button>
      <Button
        asChild
        size="lg"
        className="bg-green-600 text-white px-8 py-4 text-lg font-bold rounded-full shadow-lg hover:bg-green-700 transition"
      >
        <a
          href="https://www.google.com/maps/search/masjid+near+me/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Masjid Near Me
        </a>
      </Button>
    </div>
  </Card>
);

export default QiblaFinder;