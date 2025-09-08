import { useState } from 'react';
import HijriDate, { toHijri } from 'hijri-date/lib/safe';
import { Card } from '@/components/ui/card';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';




const IslamicCalendar = () => {
  // Use HijriDate for navigation
  const todayGregorian = new Date();
  const todayHijri = toHijri(todayGregorian);
  const [currentHijriYear, setCurrentHijriYear] = useState(todayHijri.getFullYear());
  const [currentHijriMonth, setCurrentHijriMonth] = useState(todayHijri.getMonth()); // 0-based

  // Get first day of Hijri month in Gregorian
  const firstHijriDay = new HijriDate(currentHijriYear, currentHijriMonth, 1);
  // Calculate days in Hijri month (Hijri months are 29 or 30 days)
  let daysInHijriMonth = 30;
  const testDay = new HijriDate(currentHijriYear, currentHijriMonth, 30);
  if (testDay.getMonth() !== currentHijriMonth + 1 && !(currentHijriMonth === 11 && testDay.getMonth() === 0)) {
    // 30th is still in this month
    daysInHijriMonth = 30;
  } else {
    daysInHijriMonth = 29;
  }

  // Find the weekday of the first day (in Gregorian)
  const firstDayGregorian = firstHijriDay.toGregorian();
  const startDay = firstDayGregorian.getDay(); // 0 (Sun) - 6 (Sat)

  // Generate calendar grid (array of { hijri: HijriDate, gregorian: Date })
  const calendarDays = [];
  for (let i = 0; i < startDay; i++) {
    calendarDays.push(null); // Empty cells for previous month
  }
  for (let d = 1; d <= daysInHijriMonth; d++) {
    const hijriDate = new HijriDate(currentHijriYear, currentHijriMonth, d);
    calendarDays.push({
      hijri: hijriDate,
      gregorian: hijriDate.toGregorian(),
    });
  }

  const weeks = [];
  for (let i = 0; i < calendarDays.length; i += 7) {
    weeks.push(calendarDays.slice(i, i + 7));
  }

  const goToPrevMonth = () => {
    let m = currentHijriMonth - 1;
    let y = currentHijriYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
    setCurrentHijriMonth(m);
    setCurrentHijriYear(y);
  };
  const goToNextMonth = () => {
    let m = currentHijriMonth + 1;
    let y = currentHijriYear;
    if (m > 11) {
      m = 0;
      y += 1;
    }
    setCurrentHijriMonth(m);
    setCurrentHijriYear(y);
  };
  const goToToday = () => {
    setCurrentHijriYear(todayHijri.getFullYear());
    setCurrentHijriMonth(todayHijri.getMonth());
  };

  const hijriMonthNames = [
    'Muharram', 'Safar', 'Rabiʿ al-awwal', 'Rabiʿ al-thani',
    'Jumada al-awwal', 'Jumada al-thani', 'Rajab', 'Shaʿban',
    'Ramadan', 'Shawwal', 'Dhu al-Qiʿdah', 'Dhu al-Hijjah'
  ];

  return (
    <Card className="prayer-card p-6">
      <div className="flex items-center justify-center gap-2 mb-6">
        <Calendar className="h-6 w-6 text-primary" />
        <h3 className="text-xl font-semibold">Islamic (Hijri) Calendar</h3>
      </div>

      <div className="flex items-center justify-between mb-4">
        <Button
          variant="outline"
          size="sm"
          onClick={goToPrevMonth}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-lg font-semibold">
          {hijriMonthNames[currentHijriMonth]} {currentHijriYear} AH
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={goToNextMonth}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex justify-center mb-2">
        <Button variant="outline" size="sm" onClick={goToToday} className="text-xs">Today</Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-center border-collapse">
          <thead>
            <tr className="text-muted-foreground">
              <th className="p-1">Sun</th>
              <th className="p-1">Mon</th>
              <th className="p-1">Tue</th>
              <th className="p-1">Wed</th>
              <th className="p-1">Thu</th>
              <th className="p-1">Fri</th>
              <th className="p-1">Sat</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, i) => (
              <tr key={i}>
                {week.map((cell, j) => (
                  <td key={j} className="p-1">
                    {cell ? (
                      <div
                        className={`rounded-full w-8 h-8 flex items-center justify-center mx-auto text-xs ${
                          cell.hijri.getDate() === todayHijri.getDate() &&
                          cell.hijri.getMonth() === todayHijri.getMonth() &&
                          cell.hijri.getFullYear() === todayHijri.getFullYear()
                            ? 'bg-primary text-white font-bold'
                            : ''
                        }`}
                        // title={`Gregorian: ${cell.gregorian.toLocaleDateString('en-US')}`}
                      >
                        {cell.hijri.getDate()}
                      </div>
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default IslamicCalendar;