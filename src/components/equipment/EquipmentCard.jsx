import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, Eye } from "lucide-react";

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

const getTodayStatus = (equipment, todayBookings) => {
  // Check if equipment has maintenance or retired status
  if (equipment.status === 'maintenance') {
    return { text: "Under Maintenance", color: "bg-orange-100 text-orange-800 border-orange-200" };
  }
  if (equipment.status === 'retired') {
    return { text: "Retired", color: "bg-gray-100 text-gray-800 border-gray-200" };
  }

  // Check if equipment is borrowed today
  const isBorrowedToday = todayBookings.some(booking => 
    booking.equipment_ids.includes(equipment.id)
  );

  if (isBorrowedToday) {
    return { text: "Being Borrowed Today", color: "bg-red-100 text-red-800 border-red-200" };
  } else {
    return { text: "Available Today", color: "bg-green-100 text-green-800 border-green-200" };
  }
};

export default function EquipmentCard({ equipment, onSelect, onViewDetails, isSelected, todayBookings = [] }) {
  const todayStatus = getTodayStatus(equipment, todayBookings);

  return (
    <Card className={`group transition-all duration-300 hover:shadow-xl hover:scale-[1.02] cursor-pointer overflow-hidden border-2 ${
      isSelected ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-300'
    }`}>
      <div className="relative h-48 bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
        {equipment.photo_url ? (
          <img 
            src={equipment.photo_url} 
            alt={equipment.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-16 h-16 text-slate-400" />
          </div>
        )}
        <div className="absolute top-3 right-3 flex gap-2">
          <Badge className={`${todayStatus.color} border`}>
            {todayStatus.text}
          </Badge>
        </div>
        <div className="absolute bottom-3 left-3">
          <Badge className={`${categoryColors[equipment.category]} border`}>
            {equipment.category.replace('_', ' ')}
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-6">
        <div className="space-y-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
              {equipment.name}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Serial: {equipment.serial_number}
            </p>
          </div>

          <p className="text-slate-700 text-sm line-clamp-2">
            {equipment.description}
          </p>
        </div>

        <div className="flex gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewDetails(equipment)}
            className="flex-1"
          >
            <Eye className="w-4 h-4 mr-2" />
            View Details
          </Button>
          <Button
            onClick={() => onSelect(equipment)}
            size="sm"
            className={`flex-1 transition-colors ${
              isSelected 
                ? 'bg-red-600 hover:bg-red-700' 
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isSelected ? 'Deselect' : 'Select'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}