import React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "laptops", label: "Laptops" },
  { value: "cameras", label: "Cameras" },
  { value: "audio_equipment", label: "Audio Equipment" },
  { value: "presentation_tools", label: "Presentation Tools" },
  { value: "mobile_devices", label: "Mobile Devices" },
  { value: "networking", label: "Networking" },
  { value: "tools", label: "Tools" },
  { value: "vehicles", label: "Vehicles" },
  { value: "office_furniture", label: "Office Furniture" },
  { value: "other", label: "Other" }
];

const STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "available", label: "Available" },
  { value: "borrowed", label: "Borrowed" },
  { value: "maintenance", label: "Maintenance" },
  { value: "retired", label: "Retired" }
];

export default function EquipmentFilters({ 
  filters, 
  onFiltersChange, 
  selectedCount = 0 
}) {
  const handleFilterChange = (key, value) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFiltersChange({ search: '', category: 'all', status: 'all' });
  };

  const hasActiveFilters = filters.search || filters.category !== 'all' || filters.status !== 'all';

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search equipment by name, serial number, or description..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-9 bg-white border-slate-200 focus:border-blue-500"
            />
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={filters.category}
              onValueChange={(value) => handleFilterChange('category', value)}
            >
              <SelectTrigger className="w-48 bg-white border-slate-200">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.status}
              onValueChange={(value) => handleFilterChange('status', value)}
            >
              <SelectTrigger className="w-36 bg-white border-slate-200">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="outline"
                onClick={clearFilters}
                className="border-slate-200 hover:bg-slate-50"
              >
                <X className="w-4 h-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {selectedCount > 0 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-200">
            <Badge className="bg-blue-100 text-blue-800 border-blue-200">
              {selectedCount} equipment selected
            </Badge>
            <Button size="sm" className="bg-green-600 hover:bg-green-700">
              Continue to Request
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}