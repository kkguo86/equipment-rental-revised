
import React, { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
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
  subMonths,
  isWithinInterval
} from 'date-fns';
import { ChevronLeft, ChevronRight, User } from 'lucide-react';

export default function AvailabilityCalendar({ bookings }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  const bookingsByDate = useMemo(() => {
    const map = new Map();
    bookings.forEach(booking => {
      const interval = { start: new Date(booking.start_date), end: new Date(booking.end_date) };
      eachDayOfInterval(interval).forEach(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        if (!map.has(dateStr)) {
          map.set(dateStr, []);
        }
        map.get(dateStr).push(booking);
      });
    });
    return map;
  }, [bookings]);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  return (
    <div className="p-6 bg-white rounded-2xl shadow-lg border border-slate-200">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800">{format(currentMonth, 'MMMM yyyy')}</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-px text-center text-sm font-medium text-slate-600 border-b border-l border-slate-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="py-3 bg-slate-50 border-t border-r border-slate-200">{day}</div>
        ))}
      </div>
      
      <div className="grid grid-cols-7 grid-rows-6 gap-px border-l border-slate-200">
        {calendarDays.map(day => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const dayBookings = bookingsByDate.get(dateStr) || [];
          const isToday = isSameDay(day, new Date());
          const isCurrentMonth = isSameMonth(day, currentMonth);

          return (
            <div 
              key={dateStr}
              className={`relative h-28 p-2 border-b border-r border-slate-200 transition-colors ${
                isCurrentMonth ? 'bg-white' : 'bg-slate-50'
              } ${isToday ? 'bg-blue-50' : ''}`}
            >
              <span className={`absolute top-2 left-2 text-sm font-medium ${
                isCurrentMonth ? 'text-slate-800' : 'text-slate-400'
              } ${isToday ? 'bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center' : ''}`}>
                {format(day, 'd')}
              </span>
              
              {dayBookings.length > 0 && (
                <Popover>
                  <PopoverTrigger asChild>
                    <div className="absolute inset-0 bg-red-100 opacity-70 hover:opacity-100 cursor-pointer transition-opacity"></div>
                  </PopoverTrigger>
                  <PopoverContent className="w-80">
                    <div className="space-y-4">
                      <h4 className="font-medium text-slate-800">
                        Bookings for {format(day, 'MMM d, yyyy')}
                      </h4>
                      {dayBookings.map(booking => (
                        <div key={booking.id} className="p-3 bg-slate-50 rounded-lg">
                          <div className="flex items-center gap-2 font-medium text-slate-900">
                            <User className="w-4 h-4 text-slate-500" />
                            {booking.requester_name}
                          </div>
                          {/* Removed: <p className="text-sm text-slate-600 mt-1">{booking.purpose}</p> */}
                          <Badge variant="outline" className="mt-2">{booking.requester_department}</Badge>
                        </div>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
