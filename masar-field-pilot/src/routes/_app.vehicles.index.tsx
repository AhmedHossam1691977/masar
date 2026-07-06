import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ResourcePage } from "@/components/module-page";
import { vehiclesApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserLookupInput } from "@/components/lookup-inputs";

export const Route = createFileRoute("/_app/vehicles/")({
  component: VehiclesIndexPage,
});

function VehiclesIndexPage() {
  const { hasRole } = useAuth();
  const { locale, tr } = useI18n();
  const isSupervisor = hasRole("supervisor");
  const [handoverVehicle, setHandoverVehicle] = useState<any | null>(null);
  const [toUserId, setToUserId] = useState('');
  const [odometerReading, setOdometerReading] = useState('');
  const [fuelLevel, setFuelLevel] = useState('100');
  const [receiverNotes, setReceiverNotes] = useState('');
  const [hasIssue, setHasIssue] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [handoverError, setHandoverError] = useState('');
  const [handoverSuccess, setHandoverSuccess] = useState('');

  useEffect(() => {
    if (handoverVehicle) {
      setOdometerReading(String(handoverVehicle.currentOdometer || ''));
      setToUserId('');
      setFuelLevel('100');
      setReceiverNotes('');
      setHasIssue(false);
      setHandoverError('');
      setHandoverSuccess('');
    }
  }, [handoverVehicle]);

  const submitHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverVehicle) return;
    setHandoverError('');
    setHandoverSuccess('');
    setIsSaving(true);
    try {
      await vehiclesApi.handover(handoverVehicle.id, {
        vehicleId: Number(handoverVehicle.id),
        toUserId: Number(toUserId),
        odometerReading: Number(odometerReading),
        fuelLevel: Number(fuelLevel),
        receiverNotes,
        hasIssue,
      });
      setHandoverSuccess(locale === 'ar' ? 'تم تقديم طلب تسليم السيارة بنجاح وفي انتظار موافقة المندوب.' : 'Handover requested successfully. Pending delegate acceptance.');
      setTimeout(() => {
        setHandoverVehicle(null);
        window.dispatchEvent(new Event('vehicle_updated'));
      }, 1500);
    } catch (err: any) {
      setHandoverError(err?.message || 'Failed to submit handover request');
    } finally {
      setIsSaving(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'plateNumber', label: 'Plate' },
    { key: 'brand', label: 'Brand' },
    { key: 'model', label: 'Model' },
    { key: 'branch.name', label: 'Branch' },
    { key: 'status', label: 'Status' },
    { key: 'currentCustodian.name', label: 'Custodian' },
    { key: 'currentOdometer', label: 'Odometer' },
    {
      key: 'handover_action',
      label: 'Handover',
      render: (record: any) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            setHandoverVehicle(record);
          }}
          className="text-blue-600 hover:text-blue-700 border-blue-200 hover:bg-blue-50"
        >
          {locale === 'ar' ? 'تسليم' : 'Handover'}
        </Button>
      )
    }
  ];

  return (
    <>
      <ResourcePage
        title="Vehicles"
        description="Manage fleet vehicles, status, and custody history."
        load={vehiclesApi.list}
        create={isSupervisor ? undefined : vehiclesApi.create}
        update={isSupervisor ? undefined : vehiclesApi.update}
        remove={isSupervisor ? undefined : vehiclesApi.delete}
        detailBasePath="/vehicles"
        refreshEvents={['vehicle_updated']}
        filters={isSupervisor ? [
          { name: 'page', label: 'Page', type: 'number' },
          { name: 'limit', label: 'Limit', type: 'number' },
          { name: 'keyword', label: 'Keyword' },
          { name: 'sort', label: 'Sort' },
          { name: 'year', label: 'Year', type: 'number' },
          { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'in_use', 'maintenance', 'inactive', 'out_of_service'] },
        ] : [
          { name: 'page', label: 'Page', type: 'number' },
          { name: 'limit', label: 'Limit', type: 'number' },
          { name: 'keyword', label: 'Keyword' },
          { name: 'sort', label: 'Sort' },
          { name: 'fields', label: 'Fields' },
          { name: 'branchId', label: 'Branch ID', type: 'number' },
          { name: 'year', label: 'Year', type: 'number' },
          { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'in_use', 'maintenance', 'inactive', 'out_of_service'] },
        ]}
        formFields={[
          { name: 'plateNumber', label: 'Plate number', required: true },
          { name: 'brand', label: 'Brand' },
          { name: 'model', label: 'Model' },
          { name: 'year', label: 'Year', type: 'number' },
          { name: 'color', label: 'Color' },
          { name: 'branchId', label: 'Branch ID', type: 'number' },
          { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'in_use', 'maintenance', 'inactive', 'out_of_service'] },
          { name: 'currentOdometer', label: 'Current odometer', type: 'number' },
          { name: 'notes', label: 'Notes', type: 'textarea' },
        ]}
        columns={columns}
      />

      {handoverVehicle && (
        <Dialog open={true} onOpenChange={() => setHandoverVehicle(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {locale === 'ar' ? `تسليم السيارة #${handoverVehicle.id}` : `Handover Vehicle #${handoverVehicle.id}`}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={submitHandover} className="space-y-4">
              {handoverError && <p className="rounded bg-red-50 p-2.5 text-xs font-medium text-red-600">{handoverError}</p>}
              {handoverSuccess && <p className="rounded bg-green-50 p-2.5 text-xs font-medium text-green-700">{handoverSuccess}</p>}
              
              <div className="space-y-2">
                <Label>{locale === 'ar' ? 'المندوب المستلم' : 'Recipient Delegate'}</Label>
                <UserLookupInput
                  value={toUserId}
                  onChange={(val) => setToUserId(String(val))}
                  role="representative"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>{locale === 'ar' ? 'قراءة العداد (كم)' : 'Odometer Reading (km)'}</Label>
                  <Input
                    required
                    type="number"
                    value={odometerReading}
                    onChange={(e) => setOdometerReading(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{locale === 'ar' ? 'مستوى الوقود (%)' : 'Fuel Level (%)'}</Label>
                  <Input
                    required
                    type="number"
                    min="0"
                    max="100"
                    value={fuelLevel}
                    onChange={(e) => setFuelLevel(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{locale === 'ar' ? 'ملاحظات' : 'Notes'}</Label>
                <Input
                  placeholder={locale === 'ar' ? 'اكتب أي ملاحظات هنا...' : 'Enter notes here...'}
                  value={receiverNotes}
                  onChange={(e) => setReceiverNotes(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasIssue}
                  onChange={(e) => setHasIssue(e.target.checked)}
                />
                {locale === 'ar' ? 'هل توجد مشاكل بالسيارة؟' : 'Reported issue?'}
              </label>

              <div className="flex gap-2 justify-end pt-2">
                <Button type="submit" disabled={isSaving || !toUserId}>
                  {isSaving ? (locale === 'ar' ? 'جاري الإرسال...' : 'Sending...') : (locale === 'ar' ? 'إرسال طلب التسليم' : 'Send Handover Request')}
                </Button>
                <Button type="button" variant="outline" onClick={() => setHandoverVehicle(null)} disabled={isSaving}>
                  {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
