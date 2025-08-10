
import React, { useState, useEffect } from "react";
import { BorrowRequest } from "@/api/entities";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities";
import { SendEmail } from "@/api/integrations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { format } from "date-fns";
import { CheckCircle, XCircle, Clock, Package, Shield, Mail, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  returned: "bg-blue-100 text-blue-800 border-blue-200",
  cancelled: "bg-gray-100 text-gray-800 border-gray-200"
};

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [equipment, setEquipment] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("pending");
  const [reviewDialog, setReviewDialog] = useState({ open: false, request: null, action: null });
  const [returnDialog, setReturnDialog] = useState({ open: false, request: null });
  const [reviewNotes, setReviewNotes] = useState("");
  const [returnNotes, setReturnNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const userData = await User.me();
      
      // Check if user is admin
      if (userData.role !== 'admin') {
        throw new Error("Access denied");
      }

      const [requestsData, equipmentData] = await Promise.all([
        BorrowRequest.list("-created_date"),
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

  const openReviewDialog = (request, action) => {
    setReviewDialog({ open: true, request, action });
    setReviewNotes("");
  };

  const closeReviewDialog = () => {
    setReviewDialog({ open: false, request: null, action: null });
    setReviewNotes("");
  };

  const openReturnDialog = (request) => {
    setReturnDialog({ open: true, request });
    setReturnNotes("");
  };

  const closeReturnDialog = () => {
    setReturnDialog({ open: false, request: null });
    setReturnNotes("");
  };

  const handleReviewSubmit = async () => {
    if (!reviewDialog.request) return;

    setIsProcessing(true);
    try {
      const updateData = {
        status: reviewDialog.action,
        approved_by: user.email,
        approval_date: new Date().toISOString(),
        approval_notes: reviewNotes
      };

      // Update equipment status if approved
      if (reviewDialog.action === 'approved') {
        for (const equipmentId of reviewDialog.request.equipment_ids) {
          await Equipment.update(equipmentId, { status: 'borrowed' });
        }
      }

      await BorrowRequest.update(reviewDialog.request.id, updateData);

      // Send email notification
      const statusText = reviewDialog.action === 'approved' ? 'approved' : 'rejected';
      const equipmentItems = reviewDialog.request.equipment_ids?.map(id => equipment[id]).filter(Boolean) || [];
      
      try {
        await SendEmail({
          to: reviewDialog.request.requester_email,
          subject: `Equipment Request ${statusText.charAt(0).toUpperCase() + statusText.slice(1)} - ${reviewDialog.request.id.slice(-8)}`,
          body: `Your equipment borrow request has been ${statusText}.

Request Details:
- Equipment: ${equipmentItems.map(eq => eq.name).join(', ')}
- Borrow Period: ${reviewDialog.request.start_date} to ${reviewDialog.request.end_date}
- Status: ${statusText.charAt(0).toUpperCase() + statusText.slice(1)}
- Reviewed by: ${user.full_name} (${user.email})

${reviewNotes ? `Notes: ${reviewNotes}` : ''}

${reviewDialog.action === 'approved' ? 'Please coordinate pickup of your equipment.' : 'You may submit a new request if needed.'}

Thank you,
Equipment Management Team`
        });
      } catch (emailError) {
        console.warn("Failed to send notification email:", emailError);
      }

      closeReviewDialog();
      loadData(); // Reload data
    } catch (error) {
      console.error("Failed to process request:", error);
    }
    setIsProcessing(false);
  };

  const handleReturnSubmit = async () => {
    if (!returnDialog.request) return;

    setIsProcessing(true);
    try {
      const updateData = {
        status: 'returned',
        actual_return_date: new Date().toISOString(),
        approval_notes: returnNotes ? `${returnDialog.request.approval_notes || ''}\n\nReturn Notes: ${returnNotes}` : returnDialog.request.approval_notes
      };

      // Update equipment status back to available
      for (const equipmentId of returnDialog.request.equipment_ids) {
        await Equipment.update(equipmentId, { status: 'available' });
      }

      await BorrowRequest.update(returnDialog.request.id, updateData);

      // Send email notification
      const equipmentItems = returnDialog.request.equipment_ids?.map(id => equipment[id]).filter(Boolean) || [];
      
      try {
        await SendEmail({
          to: returnDialog.request.requester_email,
          subject: `Equipment Returned - ${returnDialog.request.id.slice(-8)}`,
          body: `Your borrowed equipment has been successfully returned.

Request Details:
- Equipment: ${equipmentItems.map(eq => eq.name).join(', ')}
- Original Borrow Period: ${returnDialog.request.start_date} to ${returnDialog.request.end_date}
- Actual Return Date: ${format(new Date(), 'yyyy-MM-dd')}
- Processed by: ${user.full_name} (${user.email})

${returnNotes ? `Return Notes: ${returnNotes}` : ''}

Thank you for using our equipment borrowing system responsibly.

Best regards,
Equipment Management Team`
        });
      } catch (emailError) {
        console.warn("Failed to send notification email:", emailError);
      }

      closeReturnDialog();
      loadData(); // Reload data
    } catch (error) {
      console.error("Failed to process return:", error);
    }
    setIsProcessing(false);
  };

  const filteredRequests = requests.filter(request => {
    if (activeTab === "all") return true;
    if (activeTab === "active") return request.status === 'approved';
    return request.status === activeTab;
  });

  const getRequestStats = () => {
    return {
      pending: requests.filter(r => r.status === 'pending').length,
      active: requests.filter(r => r.status === 'approved').length,
      rejected: requests.filter(r => r.status === 'rejected').length,
      returned: requests.filter(r => r.status === 'returned').length,
      cancelled: requests.filter(r => r.status === 'cancelled').length,
      total: requests.length
    };
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-64"></div>
            {Array(3).fill(0).map((_, i) => (
              <div key={i} className="h-48 bg-slate-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <div className="max-w-6xl mx-auto text-center py-16">
          <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-900 mb-2">Access Denied</h3>
          <p className="text-slate-600">You need administrator privileges to view this page</p>
        </div>
      </div>
    );
  }

  const stats = getRequestStats();

  return (
    <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Manage Requests</h1>
            <p className="text-slate-600">Review, approve, and manage equipment borrow requests</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-yellow-800">{stats.pending}</div>
              <div className="text-sm text-yellow-600">Pending</div>
            </CardContent>
          </Card>
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-green-800">{stats.active}</div>
              <div className="text-sm text-green-600">Active</div>
            </CardContent>
          </Card>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-red-800">{stats.rejected}</div>
              <div className="text-sm text-red-600">Rejected</div>
            </CardContent>
          </Card>
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-blue-800">{stats.returned}</div>
              <div className="text-sm text-blue-600">Returned</div>
            </CardContent>
          </Card>
          <Card className="border-gray-200 bg-gray-50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-gray-800">{stats.cancelled}</div>
              <div className="text-sm text-gray-600">Cancelled</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 bg-slate-50">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-slate-800">{stats.total}</div>
              <div className="text-sm text-slate-600">Total</div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white border border-slate-200">
            <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
            <TabsTrigger value="active">Active ({stats.active})</TabsTrigger>
            <TabsTrigger value="returned">Returned</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
            <TabsTrigger value="all">All Requests</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-6 mt-6">
            {filteredRequests.length === 0 ? (
              <div className="text-center py-16">
                <Clock className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 mb-2">
                  No {activeTab === 'all' ? '' : activeTab} requests
                </h3>
                <p className="text-slate-600">
                  {activeTab === 'pending' ? 'New requests will appear here for review' : `No ${activeTab} requests found`}
                </p>
              </div>
            ) : (
              filteredRequests.map((request) => {
                const equipmentItems = request.equipment_ids?.map(id => equipment[id]).filter(Boolean) || [];

                return (
                  <Card key={request.id} className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg font-bold text-slate-900">
                            Request #{request.id.slice(-8)}
                          </CardTitle>
                          <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                            <span>{request.requester_name} ({request.requester_department})</span>
                            <span>• {format(new Date(request.created_date), 'MMM d, yyyy')}</span>
                          </div>
                        </div>
                        <Badge className={`${statusColors[request.status]} border`}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </Badge>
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
                          <div>
                            <span className="text-sm font-medium text-slate-500">Borrow Period</span>
                            <div className="mt-1 bg-blue-50 rounded-lg p-3 border border-blue-200">
                              <div className="text-sm font-medium text-blue-900">
                                {format(new Date(request.start_date), 'MMM d, yyyy')} - {format(new Date(request.end_date), 'MMM d, yyyy')}
                              </div>
                              <div className="text-blue-700 text-xs mt-1">
                                {Math.ceil((new Date(request.end_date) - new Date(request.start_date)) / (1000 * 60 * 60 * 24))} days
                              </div>
                            </div>
                          </div>
                          {request.actual_return_date && (
                            <div>
                              <span className="text-sm font-medium text-slate-500">Actual Return Date</span>
                              <div className="mt-1 text-sm font-medium text-slate-900">
                                {format(new Date(request.actual_return_date), 'MMM d, yyyy')}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {request.status === 'pending' && (
                        <div className="flex gap-3 pt-4 border-t border-slate-200">
                          <Button
                            onClick={() => openReviewDialog(request, 'approved')}
                            className="bg-green-600 hover:bg-green-700 flex-1"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Approve Request
                          </Button>
                          <Button
                            onClick={() => openReviewDialog(request, 'rejected')}
                            variant="outline"
                            className="border-red-200 text-red-700 hover:bg-red-50 flex-1"
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Reject Request
                          </Button>
                        </div>
                      )}

                      {request.status === 'approved' && (
                        <div className="flex gap-3 pt-4 border-t border-slate-200">
                          <Button
                            onClick={() => openReturnDialog(request)}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <RotateCcw className="w-4 h-4 mr-2" />
                            Mark as Returned
                          </Button>
                        </div>
                      )}

                      {request.approval_notes && (
                        <div className="pt-4 border-t border-slate-200">
                          <span className="text-sm font-medium text-slate-500">Review Notes</span>
                          <p className="mt-1 text-sm text-slate-900 bg-slate-50 p-3 rounded-lg">{request.approval_notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>
        </Tabs>

        {/* Review Dialog */}
        <Dialog open={reviewDialog.open} onOpenChange={closeReviewDialog}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {reviewDialog.action === 'approved' ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
                {reviewDialog.action === 'approved' ? 'Approve' : 'Reject'} Request
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="review-notes">
                  {reviewDialog.action === 'approved' ? 'Approval' : 'Rejection'} Notes (Optional)
                </Label>
                <Textarea
                  id="review-notes"
                  placeholder={`Add notes about this ${reviewDialog.action}...`}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="mt-2"
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={closeReviewDialog} disabled={isProcessing}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleReviewSubmit}
                  disabled={isProcessing}
                  className={reviewDialog.action === 'approved' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
                >
                  <Mail className="w-4 h-4 mr-2" />
                  {isProcessing ? 'Processing...' : `${reviewDialog.action === 'approved' ? 'Approve' : 'Reject'} & Notify`}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Return Dialog */}
        <Dialog open={returnDialog.open} onOpenChange={closeReturnDialog}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-blue-600" />
                Mark Equipment as Returned
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <p className="text-sm text-blue-800">
                  This will mark the equipment as returned and make it available for other requests. 
                  The requester will be notified via email.
                </p>
              </div>

              <div>
                <Label htmlFor="return-notes">Return Notes (Optional)</Label>
                <Textarea
                  id="return-notes"
                  placeholder="Add any notes about the equipment condition or return process..."
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  className="mt-2"
                />
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={closeReturnDialog} disabled={isProcessing}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleReturnSubmit}
                  disabled={isProcessing}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  {isProcessing ? 'Processing...' : 'Mark as Returned & Notify'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
