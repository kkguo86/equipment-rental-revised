
import React, { useState, useEffect } from "react";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, MoreHorizontal, Edit, Trash2, Shield, AlertCircle, Loader2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import EquipmentForm from "../components/equipment/EquipmentForm";

const statusColors = {
  available: "bg-green-100 text-green-800 border-green-200",
  borrowed: "bg-red-100 text-red-800 border-red-200",
  maintenance: "bg-orange-100 text-orange-800 border-orange-200",
  retired: "bg-gray-100 text-gray-800 border-gray-200"
};

export default function ManageEquipmentPage() {
  const [equipmentList, setEquipmentList] = useState([]);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [currentEquipment, setCurrentEquipment] = useState(null);
  const [equipmentToDelete, setEquipmentToDelete] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [userData, equipmentData] = await Promise.all([
        User.me(),
        Equipment.list("-created_date")
      ]);

      if (userData.role !== 'admin') {
        throw new Error("Access Denied");
      }
      setUser(userData);
      setEquipmentList(equipmentData);
    } catch (err) {
      setError(err.message);
    }
    setIsLoading(false);
  };

  const handleAdd = () => {
    setCurrentEquipment(null);
    setIsFormOpen(true);
  };

  const handleEdit = (equipment) => {
    setCurrentEquipment(equipment);
    setIsFormOpen(true);
  };

  const handleDelete = (equipment) => {
    setEquipmentToDelete(equipment);
    setIsDeleteAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (!equipmentToDelete) return;
    setIsProcessing(true);
    try {
      await Equipment.delete(equipmentToDelete.id);
      setIsDeleteAlertOpen(false);
      setEquipmentToDelete(null);
      await loadData();
    } catch (err) {
      setError("Failed to delete equipment. It might be associated with borrow requests.");
    }
    setIsProcessing(false);
  };

  const handleFormSubmit = async (formData) => {
    setIsProcessing(true);
    setError(null);
    try {
      if (currentEquipment) {
        await Equipment.update(currentEquipment.id, formData);
      } else {
        await Equipment.create(formData);
      }
      setIsFormOpen(false);
      await loadData();
    } catch (err) {
      setError("Failed to save equipment. Please check your input and try again.");
    }
    setIsProcessing(false);
  };
  
  if (isLoading) {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <div className="max-w-7xl mx-auto"><div className="animate-pulse h-96 bg-slate-200 rounded-xl"></div></div>
      </div>
    );
  }

  if (error === "Access Denied") {
    return (
      <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
        <div className="max-w-7xl mx-auto text-center py-16">
          <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-900 mb-2">Access Denied</h3>
          <p className="text-slate-600">You need administrator privileges to manage equipment.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Equipment Management</h1>
            <p className="text-slate-600 mt-1">Add, edit, and manage all company equipment</p>
          </div>
          <Button onClick={handleAdd} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" /> Add New Equipment
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="w-4 h-4 mr-1" /> {error}
          </Alert>
        )}

        <Card className="shadow-lg border-slate-200">
          <CardHeader>
            <CardTitle>Equipment Inventory ({equipmentList.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Serial Number</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {equipmentList.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.category.replace('_', ' ')}</TableCell>
                    <TableCell>{item.serial_number}</TableCell>
                    <TableCell><Badge className={statusColors[item.status] + ' border'}>{item.status}</Badge></TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="w-4 h-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(item)}><Edit className="w-4 h-4 mr-2" />Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDelete(item)} className="text-red-600"><Trash2 className="w-4 h-4 mr-2" />Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{currentEquipment ? 'Edit Equipment' : 'Add New Equipment'}</DialogTitle>
            <DialogDescription>{currentEquipment ? 'Update the details of the equipment.' : 'Fill in the form to add a new piece of equipment.'}</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <EquipmentForm
              initialData={currentEquipment}
              onSubmit={handleFormSubmit}
              onCancel={() => setIsFormOpen(false)}
              isProcessing={isProcessing}
            />
          </div>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the equipment "{equipmentToDelete?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={isProcessing} className="bg-red-600 hover:bg-red-700">
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin"/> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
