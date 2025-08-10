
import React, { useState, useEffect } from "react";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities";
import { BorrowRequest } from "@/api/entities";
import { SendEmail } from "@/api/integrations";
import { Button } from "@/components/ui/button";
import { AlertCircle, Plus, Package } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, startOfDay, endOfDay, isWithinInterval } from "date-fns";

import EquipmentCard from "../components/equipment/EquipmentCard";
import EquipmentFilters from "../components/equipment/EquipmentFilters";
import RequestWizard from "../components/requests/RequestWizard";
import EquipmentDetailsModal from "../components/equipment/EquipmentDetailsModal";

export default function EquipmentPage() {
  const navigate = useNavigate();
  const [equipment, setEquipment] = useState([]);
  const [selectedEquipment, setSelectedEquipment] = useState([]);
  const [todayBookings, setTodayBookings] = useState([]);
  const [allApprovedBookings, setAllApprovedBookings] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    status: 'all'
  });
  const [isLoading, setIsLoading] = useState(true);
  const [showRequestWizard, setShowRequestWizard] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [viewingEquipment, setViewingEquipment] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [equipmentData, userData] = await Promise.all([
        Equipment.list("-created_date"),
        User.me()
      ]);
      
      const allBookings = await BorrowRequest.filter({ status: 'approved' });
      setAllApprovedBookings(allBookings); // Store all approved bookings

      const today = new Date();
      // startOfDay and endOfDay are not strictly needed for isWithinInterval with `today`,
      // but they ensure the range covers the whole day for general date range checks.
      const todayStart = startOfDay(today);
      const todayEnd = endOfDay(today);
      
      const todaysBookings = allBookings.filter(booking => {
        const startDate = new Date(booking.start_date);
        const endDate = new Date(booking.end_date);
        return isWithinInterval(today, { start: startDate, end: endDate });
      });

      setEquipment(equipmentData);
      setUser(userData);
      setTodayBookings(todaysBookings);
    } catch (error) {
      setError("Failed to load equipment data");
    }
    setIsLoading(false);
  };

  const filteredEquipment = equipment.filter(item => {
    const matchesSearch = !filters.search || 
      item.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      item.serial_number.toLowerCase().includes(filters.search.toLowerCase()) ||
      item.description?.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesCategory = filters.category === 'all' || item.category === filters.category;
    const matchesStatus = filters.status === 'all' || item.status === filters.status;
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleSelectEquipment = (equipmentItem) => {
    setSelectedEquipment(prev => {
      const isSelected = prev.find(item => item.id === equipmentItem.id);
      if (isSelected) {
        return prev.filter(item => item.id !== equipmentItem.id);
      } else {
        return [...prev, equipmentItem];
      }
    });
  };

  const handleViewDetails = (equipmentItem) => {
    setViewingEquipment(equipmentItem);
    setIsDetailsModalOpen(true);
  };
  
  const handleCloseModal = () => {
    setIsDetailsModalOpen(false);
    setViewingEquipment(null);
  };

  const handleContinueToRequest = () => {
    if (selectedEquipment.length === 0) return;
    setShowRequestWizard(true);
  };

  const handleSubmitRequest = async (requestData) => {
    setIsSubmitting(true);
    try {
      const newRequest = await BorrowRequest.create(requestData);
      
      // Send notification email to admins
      const admins = await User.filter({ role: 'admin' });
      for (const admin of admins) {
        try {
          await SendEmail({
            to: admin.email,
            subject: `New Equipment Borrow Request - ${requestData.requester_name}`,
            body: `A new equipment borrow request has been submitted and requires your approval.

Requester: ${requestData.requester_name} (${requestData.requester_department})
Email: ${requestData.requester_email}
Equipment: ${selectedEquipment.map(eq => eq.name).join(', ')}
Borrow Period: ${requestData.start_date} to ${requestData.end_date}

Please review and approve this request in the Equipment Manager system.`
          });
        } catch (emailError) {
          console.warn("Failed to send notification email to admin:", emailError);
        }
      }

      setShowRequestWizard(false);
      setSelectedEquipment([]);
      navigate(createPageUrl("MyRequests"));
    } catch (error) {
      setError("Failed to submit request. Please try again.");
    }
    setIsSubmitting(false);
  };

  const handleCancelRequest = () => {
    setShowRequestWizard(false);
  };

  if (showRequestWizard) {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <RequestWizard
          selectedEquipment={selectedEquipment}
          onSubmit={handleSubmitRequest}
          onCancel={handleCancelRequest}
          isSubmitting={isSubmitting}
          user={user}
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-64"></div>
            <div className="h-20 bg-slate-200 rounded"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array(6).fill(0).map((_, i) => (
                <div key={i} className="h-80 bg-slate-200 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Equipment Catalog</h1>
            <p className="text-slate-600 mt-1">Browse and request professional equipment</p>
          </div>
          {user?.role === 'admin' && (
            <Button
              onClick={() => navigate(createPageUrl("ManageEquipment"))}
              className="bg-slate-700 hover:bg-slate-800"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Equipment
            </Button>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <EquipmentFilters
          filters={filters}
          onFiltersChange={setFilters}
          selectedCount={selectedEquipment.length}
        />

        {selectedEquipment.length > 0 && (
          <div className="flex justify-center">
            <Button
              onClick={handleContinueToRequest}
              size="lg"
              className="bg-green-600 hover:bg-green-700 shadow-lg"
            >
              Continue to Request ({selectedEquipment.length} items)
            </Button>
          </div>
        )}

        {filteredEquipment.length === 0 ? (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No equipment found</h3>
            <p className="text-slate-600">
              {filters.search || filters.category !== 'all' || filters.status !== 'all' 
                ? "Try adjusting your filters"
                : "No equipment has been added yet"
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEquipment.map((equipmentItem) => (
              <EquipmentCard
                key={equipmentItem.id}
                equipment={equipmentItem}
                onSelect={handleSelectEquipment}
                onViewDetails={handleViewDetails}
                isSelected={selectedEquipment.some(item => item.id === equipmentItem.id)}
                todayBookings={todayBookings}
              />
            ))}
          </div>
        )}
      </div>

      {viewingEquipment && (
        <EquipmentDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={handleCloseModal}
          equipment={viewingEquipment}
          bookings={allApprovedBookings.filter(req => req.equipment_ids.includes(viewingEquipment.id))}
        />
      )}
    </div>
  );
}
