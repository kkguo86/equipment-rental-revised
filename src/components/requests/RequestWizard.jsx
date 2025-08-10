
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { format, isBefore, startOfDay } from "date-fns";
import { CalendarIcon, CheckCircle, AlertCircle, Package, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BorrowRequest } from "@/api/entities"; // Assuming this path is correct based on the outline

export default function RequestWizard({ 
  selectedEquipment, 
  onSubmit, 
  onCancel, 
  isSubmitting,
  user 
}) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    requester_name: user?.full_name || '',
    requester_email: user?.email || '',
    requester_department: user?.department || '',
    start_date: null,
    end_date: null,
  });
  const [errors, setErrors] = useState({});
  const [availabilityErrors, setAvailabilityErrors] = useState({});
  const [bookings, setBookings] = useState([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      setIsLoadingBookings(true);
      // In a real application, you might fetch only relevant bookings
      // e.g., bookings for the selected equipment or within a certain timeframe.
      // For this example, we fetch all approved bookings.
      const approvedRequests = await BorrowRequest.filter({ status: 'approved' });
      setBookings(approvedRequests);
      setIsLoadingBookings(false);
    };
    fetchBookings();
  }, []);
  
  useEffect(() => {
    const checkAvailability = () => {
      if (!formData.start_date || !formData.end_date || isLoadingBookings) {
        setAvailabilityErrors({});
        return;
      }

      const newAvailabilityErrors = {};
      const requestedStart = startOfDay(new Date(formData.start_date));
      const requestedEnd = startOfDay(new Date(formData.end_date));

      for (const equipment of selectedEquipment) {
        // Check equipment's own status first
        if (equipment.status !== 'available') {
          newAvailabilityErrors[equipment.id] = `Item is not available (status: ${equipment.status}).`;
          continue; // Move to the next equipment
        }

        const equipmentBookings = bookings.filter(b => 
          b.equipment_ids && b.equipment_ids.includes(equipment.id) // Ensure equipment_ids exists and includes the current equipment
        );
        
        for (const booking of equipmentBookings) {
          const bookingStart = startOfDay(new Date(booking.start_date));
          const bookingEnd = startOfDay(new Date(booking.end_date));
          
          // Check for overlap: (StartA <= EndB) and (EndA >= StartB)
          if (requestedStart <= bookingEnd && requestedEnd >= bookingStart) {
            newAvailabilityErrors[equipment.id] = `Booked from ${format(bookingStart, 'MMM d, yyyy')} to ${format(bookingEnd, 'MMM d, yyyy')}.`;
            break; // No need to check other bookings for this equipment
          }
        }
      }
      setAvailabilityErrors(newAvailabilityErrors);
    };

    checkAvailability();
  }, [formData.start_date, formData.end_date, selectedEquipment, bookings, isLoadingBookings]);

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing or selecting dates
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
    // Also clear general availability error if dates change
    if (field === 'start_date' || field === 'end_date') {
      setErrors(prev => ({ ...prev, availability: null }));
    }
  };

  const validateStep = (currentStep) => {
    const newErrors = {};

    if (currentStep === 1) {
      if (!formData.requester_name) newErrors.requester_name = 'Name is required';
      if (!formData.requester_email) newErrors.requester_email = 'Email is required';
      if (!formData.requester_department) newErrors.requester_department = 'Department is required';
    }

    if (currentStep === 2) { 
      if (!formData.start_date) newErrors.start_date = 'Start date is required';
      if (!formData.end_date) newErrors.end_date = 'End date is required';
      if (formData.start_date && formData.end_date) {
        if (isBefore(startOfDay(new Date(formData.end_date)), startOfDay(new Date(formData.start_date)))) {
          newErrors.end_date = 'End date must be after start date';
        }
        // Ensure start date is not in the past relative to today's date
        if (isBefore(startOfDay(new Date(formData.start_date)), startOfDay(new Date()))) {
          newErrors.start_date = 'Start date cannot be in the past';
        }
      }
      // Check for availability errors only if dates are selected and loaded
      if (formData.start_date && formData.end_date && !isLoadingBookings && Object.keys(availabilityErrors).length > 0) {
        newErrors.availability = 'Please resolve booking conflicts before proceeding.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    setStep(prev => prev - 1);
  };

  const handleSubmit = () => {
    // Re-validate step 2 before final submission
    if (validateStep(2)) { 
      const requestData = {
        ...formData,
        equipment_ids: selectedEquipment.map(eq => eq.id),
        start_date: format(new Date(formData.start_date), 'yyyy-MM-dd'),
        end_date: format(new Date(formData.end_date), 'yyyy-MM-dd')
      };
      onSubmit(requestData);
    }
  };

  const stepTitles = {
    1: "Requester Info",
    2: "Borrow Period",
    3: "Review & Submit"
  };

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="border-slate-200 shadow-xl">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-slate-50 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold text-slate-900">
              Equipment Borrow Request
            </CardTitle>
            <Badge variant="outline" className="text-blue-700 border-blue-200">
              Step {step} of 3
            </Badge>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-sm text-slate-600 mb-2">
              {Object.values(stepTitles).map((title, index) => (
                <span key={title} className={step > index ? 'text-blue-600 font-medium' : ''}>
                  {title}
                </span>
              ))}
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-blue-600 to-blue-700 h-2 rounded-full transition-all duration-500"
                style={{ width: `${(step / 3) * 100}%` }}
              ></div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-8">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-6"
              >
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="requester_name">Full Name *</Label>
                    <Input
                      id="requester_name"
                      value={formData.requester_name}
                      onChange={(e) => updateFormData('requester_name', e.target.value)}
                      className={errors.requester_name ? 'border-red-500' : ''}
                    />
                    {errors.requester_name && (
                      <p className="text-red-500 text-sm flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.requester_name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="requester_email">Email Address *</Label>
                    <Input
                      id="requester_email"
                      type="email"
                      value={formData.requester_email}
                      onChange={(e) => updateFormData('requester_email', e.target.value)}
                      className={errors.requester_email ? 'border-red-500' : ''}
                    />
                    {errors.requester_email && (
                      <p className="text-red-500 text-sm flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.requester_email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="requester_department">Department *</Label>
                  <Input
                    id="requester_department"
                    value={formData.requester_department}
                    onChange={(e) => updateFormData('requester_department', e.target.value)}
                    className={errors.requester_department ? 'border-red-500' : ''}
                  />
                  {errors.requester_department && (
                    <p className="text-red-500 text-sm flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.requester_department}
                    </p>
                  )}
                </div>

                {/* Selected Equipment Preview */}
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Package className="w-5 h-5 text-blue-600" />
                    Selected Equipment ({selectedEquipment.length})
                  </h4>
                  <div className="grid gap-2">
                    {selectedEquipment.map((equipment) => (
                      <div key={equipment.id} className="flex items-center justify-between bg-white rounded-lg p-3">
                        <span className="font-medium">{equipment.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {equipment.serial_number}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-6"
              >
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <Label>Borrow Start Date *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={`w-full justify-start text-left font-normal ${
                            !formData.start_date ? 'text-slate-400' : ''
                          } ${errors.start_date ? 'border-red-500' : ''}`}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.start_date ? 
                            format(new Date(formData.start_date), 'PPP') : 
                            'Select start date'
                          }
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.start_date ? new Date(formData.start_date) : undefined}
                          onSelect={(date) => updateFormData('start_date', date)}
                          disabled={(date) => isBefore(startOfDay(date), startOfDay(new Date()))}
                        />
                      </PopoverContent>
                    </Popover>
                    {errors.start_date && (
                      <p className="text-red-500 text-sm flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.start_date}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <Label>Expected Return Date *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={`w-full justify-start text-left font-normal ${
                            !formData.end_date ? 'text-slate-400' : ''
                          } ${errors.end_date ? 'border-red-500' : ''}`}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.end_date ? 
                            format(new Date(formData.end_date), 'PPP') : 
                            'Select return date'
                          }
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.end_date ? new Date(formData.end_date) : undefined}
                          onSelect={(date) => updateFormData('end_date', date)}
                          disabled={(date) => {
                            if (formData.start_date) {
                              // Disable dates before the selected start date AND before today
                              return isBefore(startOfDay(date), startOfDay(new Date(formData.start_date))) || isBefore(startOfDay(date), startOfDay(new Date()));
                            }
                            // If no start date, just disable dates before today
                            return isBefore(startOfDay(date), startOfDay(new Date()));
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                    {errors.end_date && (
                      <p className="text-red-500 text-sm flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.end_date}
                      </p>
                    )}
                  </div>
                </div>

                {isLoadingBookings && (formData.start_date || formData.end_date) && (
                  <div className="flex items-center gap-2 text-slate-500 mt-4">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Checking availability...</span>
                  </div>
                )}
                
                {Object.keys(availabilityErrors).length > 0 && (
                  <div className="bg-red-50 rounded-xl p-4 border border-red-200 space-y-2 mt-4">
                    <h4 className="font-semibold text-red-800 flex items-center gap-1">
                      <AlertCircle className="w-5 h-5" /> Booking Conflicts Found:
                    </h4>
                    {selectedEquipment.map(equipment => 
                      availabilityErrors[equipment.id] && (
                        <div key={equipment.id} className="flex items-start gap-2 text-red-700">
                          <AlertCircle className="w-4 h-4 mt-1 flex-shrink-0" />
                          <p>
                            <span className="font-bold">{equipment.name}</span>: {availabilityErrors[equipment.id]}
                          </p>
                        </div>
                      )
                    )}
                    {errors.availability && (
                      <p className="text-red-700 text-sm flex items-center gap-1 mt-2">
                        <AlertCircle className="w-4 h-4" />
                        {errors.availability}
                      </p>
                    )}
                  </div>
                )}
                
                {formData.start_date && formData.end_date && Object.keys(availabilityErrors).length === 0 && !isLoadingBookings && (
                  <div className="bg-green-50 rounded-xl p-4 border border-green-200 mt-4">
                    <div className="flex items-center gap-2 text-green-700">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-medium">
                        All selected items are available for these dates!
                        {/* Optionally show duration if everything is fine */}
                        {formData.start_date && formData.end_date && (
                          <span> (Duration: {Math.ceil((new Date(formData.end_date).getTime() - new Date(formData.start_date).getTime()) / (1000 * 60 * 60 * 24))} days)</span>
                        )}
                      </span>
                    </div>
                  </div>
                )}

                {/* Removed the original duration display as it's now integrated or redundant */}
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className="space-y-6"
              >
                <div className="bg-slate-50 rounded-xl p-6 space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">Review Your Request</h3>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm text-slate-500">Requester:</span>
                        <p className="font-medium">{formData.requester_name}</p>
                      </div>
                      <div>
                        <span className="text-sm text-slate-500">Department:</span>
                        <p className="font-medium">{formData.requester_department}</p>
                      </div>
                      <div>
                        <span className="text-sm text-slate-500">Email:</span>
                        <p className="font-medium">{formData.requester_email}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm text-slate-500">Borrow Period:</span>
                        <p className="font-medium">
                          {formData.start_date && formData.end_date ? `${format(new Date(formData.start_date), 'PPP')} - ${format(new Date(formData.end_date), 'PPP')}` : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <span className="text-sm text-slate-500">Duration:</span>
                        <p className="font-medium">
                          {formData.start_date && formData.end_date ? `${Math.ceil((new Date(formData.end_date).getTime() - new Date(formData.start_date).getTime()) / (1000 * 60 * 60 * 24))} days` : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm text-slate-500">Equipment ({selectedEquipment.length} items):</span>
                    <div className="grid gap-2 mt-2">
                      {selectedEquipment.map((equipment) => (
                        <div key={equipment.id} className="flex items-center justify-between bg-white rounded-lg p-3">
                          <span className="font-medium">{equipment.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {equipment.serial_number}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t border-slate-200">
            <div>
              {step > 1 && (
                <Button
                  variant="outline"
                  onClick={prevStep}
                  disabled={isSubmitting}
                >
                  Previous
                </Button>
              )}
            </div>
            
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              
              {step < 3 ? (
                <Button
                  onClick={nextStep}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Next
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting || Object.keys(availabilityErrors).length > 0 || isLoadingBookings} // Disable if submitting or conflicts exist
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
