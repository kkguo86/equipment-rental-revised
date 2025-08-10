import React, { useState, useEffect } from "react";
import { BorrowRequest } from "@/api/entities";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities";
import { SendEmail } from "@/api/integrations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { FileText, Clock, CheckCircle, XCircle, Package, Calendar, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  returned: "bg-blue-100 text-blue-800 border-blue-200",
  cancelled: "bg-gray-100 text-gray-800 border-gray-200"
};

const statusIcons = {
  pending: Clock,
  approved: CheckCircle,
  rejected: XCircle,
  returned: Package,
  cancelled: XCircle
};

export default function MyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [equipment, setEquipment] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const userData = await User.me();
      const [requestsData, equipmentData] = await Promise.all([
        BorrowRequest.filter({ requester_email: userData.email }, "-created_date"),
        Equipment.list()
      ]);

      // Create equipment lookup
      const equipmentLookup = {};
      equipmentData.forEach(eq => {
        equipmentLookup[eq.id] = eq;
      });

      setRequests(requestsData);
      setEquipment(equipmentLookup);
      setUser(userData);
    } catch (error) {
      console.error("Failed to load requests:", error);
    }
    setIsLoading(false);
  };

  const handleCancelRequest = async (request) => {
    setIsCancelling(true);
    try {
      // Update request status to cancelled
      await BorrowRequest.update(request.id, {
        status: 'cancelled',
        approval_notes: `${request.approval_notes || ''}\n\nRequest cancelled by user on ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}`
      });

      // If the request was approved, update equipment status back to available
      if (request.status === 'approved') {
        for (const equipmentId of request.equipment_ids) {
          await Equipment.update(equipmentId, { status: 'available' });
        }
      }

      // Send notification email to admins
      const admins = await User.filter({ role: 'admin' });
      const equipmentItems = request.equipment_ids?.map(id => equipment[id]).filter(Boolean) || [];
      
      for (const admin of admins) {
        try {
          await SendEmail({
            to: admin.email,
            subject: `Equipment Request Cancelled - ${request.id.slice(-8)}`,
            body: `A borrow request has been cancelled by the user.

Request Details:
- Requester: ${request.requester_name} (${request.requester_department})
- Email: ${request.requester_email}
- Equipment: ${equipmentItems.map(eq => eq.name).join(', ')}
- Original Borrow Period: ${request.start_date} to ${request.end_date}
- Previous Status: ${request.status}
- Cancelled Date: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}

${request.status === 'approved' ? 'The equipment has been automatically made available again.' : ''}

Best regards,
Equipment Management System`
          });
        } catch (emailError) {
          console.warn("Failed to send notification email to admin:", emailError);
        }
      }

      // Reload data to show updated status
      await loadData();
    } catch (error) {
      console.error("Failed to cancel request:", error);
    }
    setIsCancelling(false);
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <div className="max-w-5xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-64"></div>
            {Array(3).fill(0).map((_, i) => (
              <div key={i} className="h-40 bg-slate-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My Requests</h1>
          <p className="text-slate-600 mt-1">Track your equipment borrow requests</p>
        </div>

        {requests.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No requests yet</h3>
            <p className="text-slate-600">Your equipment borrow requests will appear here</p>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((request) => {
              const StatusIcon = statusIcons[request.status];
              const equipmentItems = request.equipment_ids?.map(id => equipment[id]).filter(Boolean) || [];
              const canCancel = ['pending', 'approved'].includes(request.status);

              return (
                <Card key={request.id} className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader className="pb-4">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg font-bold text-slate-900">
                        Request #{request.id.slice(-8)}
                      </CardTitle>
                      <div className="flex items-center gap-3">
                        <Badge className={`${statusColors[request.status]} border flex items-center gap-1`}>
                          <StatusIcon className="w-3 h-3" />
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </Badge>
                        {canCancel && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                disabled={isCancelling}
                              >
                                <Trash2 className="w-4 h-4 mr-1" />
                                Cancel
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Cancel Request?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to cancel this equipment borrow request? This action cannot be undone.
                                  {request.status === 'approved' && (
                                    <span className="block mt-2 text-amber-600 font-medium">
                                      Note: This request has been approved. Cancelling will make the equipment available for others.
                                    </span>
                                  )}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Keep Request</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleCancelRequest(request)}
                                  className="bg-red-600 hover:bg-red-700"
                                  disabled={isCancelling}
                                >
                                  {isCancelling ? 'Cancelling...' : 'Yes, Cancel Request'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <span>Submitted {format(new Date(request.created_date), 'MMM d, yyyy')}</span>
                      {request.approval_date && (
                        <span>• {request.status === 'approved' ? 'Approved' : 'Reviewed'} {format(new Date(request.approval_date), 'MMM d, yyyy')}</span>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div>
                          <span className="text-sm font-medium text-slate-500">Equipment ({equipmentItems.length})</span>
                          <div className="mt-2 space-y-2">
                            {equipmentItems.map((item) => (
                              <div key={item.id} className="flex items-center gap-3 p-2 bg-slate-50 rounded-lg">
                                <Package className="w-4 h-4 text-slate-400" />
                                <span className="font-medium">{item.name}</span>
                                <span className="text-xs text-slate-500">({item.serial_number})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium text-slate-500">Borrow Period</span>
                        </div>
                        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                          <div className="text-sm">
                            <div className="font-medium text-blue-900">
                              {format(new Date(request.start_date), 'MMM d, yyyy')} - {format(new Date(request.end_date), 'MMM d, yyyy')}
                            </div>
                            <div className="text-blue-700 mt-1">
                              {Math.ceil((new Date(request.end_date) - new Date(request.start_date)) / (1000 * 60 * 60 * 24))} days
                            </div>
                          </div>
                        </div>

                        {request.approved_by && (
                          <div>
                            <span className="text-sm font-medium text-slate-500">
                              {request.status === 'approved' ? 'Approved by' : 'Reviewed by'}
                            </span>
                            <p className="mt-1 text-sm text-slate-900">{request.approved_by}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {request.approval_notes && (
                      <div>
                        <span className="text-sm font-medium text-slate-500">Notes</span>
                        <p className="mt-1 text-sm text-slate-900 bg-slate-50 p-3 rounded-lg">{request.approval_notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}