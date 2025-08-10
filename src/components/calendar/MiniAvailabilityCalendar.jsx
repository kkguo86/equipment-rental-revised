import React, { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  format, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function MiniAvailabilityCalendar({ bookings }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  const bookedDates = useMemo(() => {
    const dates = new Set();
    bookings.forEach(booking => {
      const interval = { start: new Date(booking.start_date), end: new Date(booking.end_date) };
      eachDayOfInterval(interval).forEach(day => {
        dates.add(format(day, 'yyyy-MM-dd'));
      });
    });
    return dates;
  }, [bookings]);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  return (
    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-800">{format(currentMonth, 'MMMM yyyy')}</h3>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs text-slate-500">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => (
          <div key={day} className="font-medium">{day}</div>
        ))}
      </div>
      
      <div className="grid grid-cols-7 gap-y-1 mt-2">
        {calendarDays.map(day => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const isBooked = bookedDates.has(dateStr);
          const isToday = isSameDay(day, new Date());
          const isCurrentMonth = isSameMonth(day, currentMonth);

          return (
            <div 
              key={dateStr}
              className={`flex items-center justify-center h-7 rounded-full text-xs transition-colors ${
                !isCurrentMonth ? 'text-slate-300' 
                : isBooked ? 'bg-red-200 text-red-800'
                : isToday ? 'bg-blue-600 text-white' 
                : 'text-slate-700'
              }`}
            >
              {format(day, 'd')}
            </div>
          );
        })}
      </div>
    </div>
  );
}