
import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { UploadFile } from "@/api/integrations";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Upload, Loader2, Package, Image as ImageIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

const CATEGORIES = ["laptops", "cameras", "audio_equipment", "presentation_tools", "mobile_devices", "networking", "tools", "vehicles", "office_furniture", "other"];
const STATUS_OPTIONS = ["available", "borrowed", "maintenance", "retired"];

export default function EquipmentForm({ initialData, onSubmit, onCancel, isProcessing }) {
  const [formData, setFormData] = useState(initialData || {
    name: "",
    category: "",
    description: "",
    serial_number: "",
    status: "available",
    photo_url: ""
  });
  const [errors, setErrors] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    setFormData(initialData || {
      name: "",
      category: "",
      description: "",
      serial_number: "",
      status: "available",
      photo_url: ""
    });
    setErrors({});
  }, [initialData]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    setErrors(prev => ({ ...prev, photo_url: null }));
    try {
      const { file_url } = await UploadFile({ file });
      handleInputChange('photo_url', file_url);
    } catch (error) {
      console.error("Photo upload failed:", error);
      setErrors(prev => ({ ...prev, photo_url: "Photo upload failed. Please try again." }));
    }
    setIsUploading(false);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name) newErrors.name = "Name is required.";
    if (!formData.category) newErrors.category = "Category is required.";
    if (!formData.serial_number) newErrors.serial_number = "Serial number is required.";
    if (!formData.status) newErrors.status = "Status is required.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="name">Equipment Name *</Label>
          <Input id="name" value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)} />
          {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="serial_number">Serial Number *</Label>
          <Input id="serial_number" value={formData.serial_number} onChange={(e) => handleInputChange('serial_number', e.target.value)} />
          {errors.serial_number && <p className="text-sm text-red-600">{errors.serial_number}</p>}
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={formData.description} onChange={(e) => handleInputChange('description', e.target.value)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="category">Category *</Label>
          <Select value={formData.category} onValueChange={(value) => handleInputChange('category', value)}>
            <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(cat => <SelectItem key={cat} value={cat}>{cat.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}
            </SelectContent>
          </Select>
          {errors.category && <p className="text-sm text-red-600">{errors.category}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status *</Label>
          <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
            <SelectTrigger><SelectValue placeholder="Select a status" /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(stat => <SelectItem key={stat} value={stat}>{stat.charAt(0).toUpperCase() + stat.slice(1)}</SelectItem>)}
            </SelectContent>
          </Select>
          {errors.status && <p className="text-sm text-red-600">{errors.status}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="photo_url">Photo</Label>
        <div className="flex items-center gap-4">
          <div className="w-24 h-24 bg-slate-100 rounded-lg flex items-center justify-center border">
            {formData.photo_url ? <img src={formData.photo_url} alt="Equipment" className="w-full h-full object-cover rounded-lg" /> : <ImageIcon className="w-8 h-8 text-slate-400" />}
          </div>
          <Input id="photo-upload" type="file" onChange={handlePhotoUpload} className="hidden" accept="image/*" />
          <Button type="button" variant="outline" onClick={() => document.getElementById('photo-upload').click()} disabled={isUploading}>
            {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
            {isUploading ? 'Uploading...' : 'Upload Image'}
          </Button>
        </div>
        {errors.photo_url && <p className="text-sm text-red-600">{errors.photo_url}</p>}
      </div>

      <div className="flex justify-end gap-4 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isProcessing}>Cancel</Button>
        <Button type="submit" disabled={isProcessing || isUploading} className="bg-blue-600 hover:bg-blue-700">
          {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          {initialData ? 'Save Changes' : 'Add Equipment'}
        </Button>
      </div>
    </form>
  );
}
