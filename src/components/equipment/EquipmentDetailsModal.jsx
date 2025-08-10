import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Package, Calendar as CalendarIcon, X } from "lucide-react";
import MiniAvailabilityCalendar from "../calendar/MiniAvailabilityCalendar";

const categoryColors = {
  laptops: "bg-blue-100 text-blue-800 border-blue-200",
  cameras: "bg-purple-100 text-purple-800 border-purple-200",
  audio_equipment: "bg-green-100 text-green-800 border-green-200",
  presentation_tools: "bg-orange-100 text-orange-800 border-orange-200",
  mobile_devices: "bg-pink-100 text-pink-800 border-pink-200",
  networking: "bg-indigo-100 text-indigo-800 border-indigo-200",
  tools: "bg-gray-100 text-gray-800 border-gray-200",
  vehicles: "bg-red-100 text-red-800 border-red-200",
  office_furniture: "bg-yellow-100 text-yellow-800 border-yellow-200",
  other: "bg-slate-100 text-slate-800 border-slate-200"
};

const statusColors = {
  available: "bg-green-100 text-green-800 border-green-200",
  borrowed: "bg-red-100 text-red-800 border-red-200",
  maintenance: "bg-orange-100 text-orange-800 border-orange-200",
  retired: "bg-gray-100 text-gray-800 border-gray-200"
};

export default function EquipmentDetailsModal({ isOpen, onClose, equipment, bookings }) {
  if (!equipment) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative h-64 md:h-full">
            {equipment.photo_url ? (
              <img src={equipment.photo_url} alt={equipment.name} className="w-full h-full object-cover rounded-l-lg" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-l-lg">
                <Package className="w-24 h-24 text-slate-300" />
              </div>
            )}
          </div>

          <div className="p-8 space-y-6">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-slate-900">{equipment.name}</DialogTitle>
              <DialogDescription className="text-slate-600">{equipment.serial_number}</DialogDescription>
            </DialogHeader>

            <div className="flex flex-wrap gap-2">
              <Badge className={categoryColors[equipment.category] + ' border'}>
                {equipment.category.replace(/_/g, ' ')}
              </Badge>
              <Badge className={statusColors[equipment.status] + ' border'}>
                {equipment.status}
              </Badge>
            </div>

            <p className="text-slate-700">{equipment.description || "No description provided."}</p>

            <div>
              <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-blue-600" />
                Availability Calendar
              </h4>
              <MiniAvailabilityCalendar bookings={bookings} />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}