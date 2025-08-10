import React, { useState, useEffect, useMemo } from "react";
import { Equipment } from "@/api/entities";
import { BorrowRequest } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Package, Calendar as CalendarIcon, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AvailabilityCalendar from "../components/calendar/AvailabilityCalendar";

export default function CalendarPage() {
  const [equipment, setEquipment] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [equipmentData, requestsData] = await Promise.all([
        Equipment.list("-created_date"),
        BorrowRequest.filter({ status: 'approved' })
      ]);
      setEquipment(equipmentData);
      setRequests(requestsData);
      if (equipmentData.length > 0) {
        setSelectedEquipment(equipmentData[0]);
      }
    } catch (err) {
      setError("Failed to load calendar data. Please try again.");
      console.error(err);
    }
    setIsLoading(false);
  };

  const filteredBookings = useMemo(() => {
    if (!selectedEquipment) return [];
    return requests.filter(req => req.equipment_ids.includes(selectedEquipment.id));
  }, [requests, selectedEquipment]);

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <div className="animate-pulse flex gap-6 max-w-7xl mx-auto">
          <div className="w-1/4 space-y-4">
            <div className="h-10 bg-slate-200 rounded w-full"></div>
            <div className="h-96 bg-slate-200 rounded-xl"></div>
          </div>
          <div className="w-3/4 space-y-4">
            <div className="h-10 bg-slate-200 rounded w-1/2"></div>
            <div className="h-96 bg-slate-200 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Availability Calendar</h1>
          <p className="text-slate-600 mt-1">Check equipment booking schedules</p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="lg:w-1/4">
            <Card className="shadow-lg border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-blue-600" />
                  Select Equipment
                </CardTitle>
              </CardHeader>
              <CardContent className="p-2">
                <ScrollArea className="h-[500px]">
                  <div className="space-y-2 p-2">
                    {equipment.map(item => (
                      <button
                        key={item.id}
                        onClick={() => setSelectedEquipment(item)}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${
                          selectedEquipment?.id === item.id 
                            ? 'bg-blue-100 text-blue-800 font-medium' 
                            : 'hover:bg-slate-100'
                        }`}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          <div className="lg:w-3/4">
            {selectedEquipment ? (
              <AvailabilityCalendar bookings={filteredBookings} />
            ) : (
              <div className="flex items-center justify-center h-full bg-white rounded-2xl shadow-lg border border-slate-200 text-center p-12">
                <div>
                  <CalendarIcon className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    {equipment.length > 0 ? 'Select an item to view its calendar' : 'No equipment available'}
                  </h3>
                  <p className="text-slate-600">
                    {equipment.length > 0 
                      ? 'Choose an equipment from the list on the left.'
                      : 'Add equipment in the management section to see calendars.'
                    }
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}