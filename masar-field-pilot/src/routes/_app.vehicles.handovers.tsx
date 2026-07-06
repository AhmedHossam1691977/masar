import { createFileRoute } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, vehiclesApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserLookupInput } from "@/components/lookup-inputs";

export const Route = createFileRoute("/_app/vehicles/handovers")({
  component: HandoversPage,
});

function HandoversPage() {
  const { hasRole } = useAuth();
  const { locale } = useI18n();
  const isRepresentative = hasRole("representative");

  const [handovers, setHandovers] = useState<any[]>([]);
  const [myVehicle, setMyVehicle] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingVehicle, setIsLoadingVehicle] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [acceptingHandover, setAcceptingHandover] = useState<any | null>(null);
  const [rejectingHandover, setRejectingHandover] = useState<any | null>(null);
  const [receiverNotes, setReceiverNotes] = useState("");
  const [vehicleImage, setVehicleImage] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Handover state (when delegate transfers vehicle to another delegate)
  const [handoverVehicle, setHandoverVehicle] = useState<any | null>(null);
  const [toUserId, setToUserId] = useState('');
  const [odometerReading, setOdometerReading] = useState('');
  const [fuelLevel, setFuelLevel] = useState('100');
  const [senderNotes, setSenderNotes] = useState('');
  const [hasIssue, setHasIssue] = useState(false);
  const [isHandingOver, setIsHandingOver] = useState(false);
  const [handoverError, setHandoverError] = useState('');
  const [handoverSuccess, setHandoverSuccess] = useState('');

  const loadPending = async () => {
    setIsLoading(true);
    setIsLoadingVehicle(true);
    setError("");
    try {
      const [handoversRes, vehicleRes] = await Promise.all([
        vehiclesApi.listPendingHandovers(),
        vehiclesApi.getMyVehicle()
      ]);
      setHandovers((handoversRes as any)?.handovers || handoversRes || []);
      setMyVehicle((vehicleRes as any)?.data?.vehicle || (vehicleRes as any)?.vehicle || null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load pending handovers");
    } finally {
      setIsLoading(false);
      setIsLoadingVehicle(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  useEffect(() => {
    if (handoverVehicle) {
      setOdometerReading(String(handoverVehicle.currentOdometer || ''));
      setToUserId('');
      setFuelLevel('100');
      setSenderNotes('');
      setHasIssue(false);
      setHandoverError('');
      setHandoverSuccess('');
    }
  }, [handoverVehicle]);

  const handleAccept = async (e: FormEvent) => {
    e.preventDefault();
    if (!acceptingHandover) return;
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append("receiverNotes", receiverNotes);
      if (vehicleImage) {
        formData.append("image", vehicleImage);
      }
      await vehiclesApi.acceptHandover(acceptingHandover.id, formData);
      setMessage(locale === 'ar' ? 'تم قبول العهدة ونقل حيازة السيارة بنجاح.' : "Handover accepted and custody transferred successfully.");
      setAcceptingHandover(null);
      setReceiverNotes("");
      setVehicleImage(null);
      await loadPending();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to accept handover");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReject = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectingHandover) return;
    setError("");
    setMessage("");
    setIsSaving(true);
    try {
      await vehiclesApi.rejectHandover(rejectingHandover.id, { receiverNotes });
      setMessage(locale === 'ar' ? 'تم رفض طلب نقل العهدة.' : "Handover request rejected.");
      setRejectingHandover(null);
      setReceiverNotes("");
      await loadPending();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to reject handover");
    } finally {
      setIsSaving(false);
    }
  };

  const handleHandoverSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!handoverVehicle) return;
    setHandoverError('');
    setHandoverSuccess('');
    setIsHandingOver(true);
    try {
      await vehiclesApi.handover(handoverVehicle.id, {
        vehicleId: Number(handoverVehicle.id),
        toUserId: Number(toUserId),
        odometerReading: Number(odometerReading),
        fuelLevel: Number(fuelLevel),
        receiverNotes: senderNotes,
        hasIssue,
      });
      setHandoverSuccess(locale === 'ar' ? 'تم تقديم طلب نقل العهدة بنجاح.' : 'Handover requested successfully.');
      setTimeout(() => {
        setHandoverVehicle(null);
        loadPending();
      }, 1500);
    } catch (err: any) {
      setHandoverError(err?.message || 'Failed to submit handover request');
    } finally {
      setIsHandingOver(false);
    }
  };

  const pageTitle = isRepresentative 
    ? (locale === 'ar' ? 'مركبتي' : 'My Vehicle')
    : (locale === 'ar' ? 'استلام المركبات' : 'Vehicle Handovers');

  const pageDescription = isRepresentative
    ? (locale === 'ar' ? 'عرض تفاصيل مركبتك الحالية وإدارة طلبات الاستلام والعهد.' : 'View your current vehicle details and manage custody handovers.')
    : (locale === 'ar' ? 'مراجعة واعتماد طلبات نقل عهدة السيارات المرسلة إليك.' : 'Review and accept vehicle custody transfers sent to you.');

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{pageTitle}</h1>
        <p className="text-sm text-slate-600">{pageDescription}</p>
      </div>

      {/* Current Vehicle Custody Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 shadow-sm hover:shadow duration-200">
        <h2 className="text-lg font-bold text-slate-900 border-b pb-2">
          {locale === 'ar' ? 'مركبتي الحالية' : 'My Current Vehicle'}
        </h2>
        {isLoadingVehicle && <p className="text-slate-500 text-sm">Loading vehicle details...</p>}
        {!isLoadingVehicle && !myVehicle && (
          <p className="text-sm text-slate-500 italic">
            {locale === 'ar' ? 'ليس لديك سيارة في عهدتك حالياً.' : 'You currently do not have a vehicle in your custody.'}
          </p>
        )}
        {!isLoadingVehicle && myVehicle && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-semibold text-slate-500 block">{locale === 'ar' ? 'الماركة والموديل' : 'Brand & Model'}</span>
              <span className="text-slate-900 font-bold text-base mt-0.5 block">{myVehicle.brand} {myVehicle.model}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-500 block">{locale === 'ar' ? 'رقم اللوحة' : 'Plate Number'}</span>
              <span className="text-slate-900 font-bold text-base mt-0.5 block">{myVehicle.plateNumber}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-500 block">{locale === 'ar' ? 'عداد المسافة' : 'Odometer'}</span>
              <span className="text-slate-900 font-bold text-base mt-0.5 block">{myVehicle.currentOdometer || 0} km</span>
            </div>
            <div>
              <span className="font-semibold text-slate-500 block">{locale === 'ar' ? 'الحالة' : 'Status'}</span>
              <span className="mt-1 block">
                <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800 uppercase">
                  {myVehicle.status}
                </span>
              </span>
            </div>
            {isRepresentative && (
              <div className="col-span-2 md:col-span-4 border-t pt-3 mt-1 flex justify-end">
                <Button
                  type="button"
                  onClick={() => setHandoverVehicle(myVehicle)}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  {locale === 'ar' ? 'تسليم السيارة لمندوب آخر' : 'Handover to Another Delegate'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      {acceptingHandover && (
        <form onSubmit={handleAccept} className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 shadow-sm">
          <h2 className="font-semibold text-slate-900">Accept Handover (Vehicle #{acceptingHandover.vehicleId})</h2>
          <p className="text-sm text-slate-500">
            You are accepting custody of vehicle <strong>{acceptingHandover.vehicle?.plateNumber}</strong>.
            Please inspect the vehicle, upload a photo, and verify the odometer ({acceptingHandover.odometerReading} km) and fuel level ({acceptingHandover.fuelLevel}%).
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Vehicle Photo</Label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setVehicleImage(e.target.files?.[0] || null)}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Receiver Notes</Label>
              <Input
                placeholder="Enter condition notes or comments..."
                value={receiverNotes}
                onChange={(e) => setReceiverNotes(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Accepting..." : "Confirm & Accept"}
            </Button>
            <Button type="button" variant="outline" onClick={() => { setAcceptingHandover(null); setReceiverNotes(""); setVehicleImage(null); }} disabled={isSaving}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {rejectingHandover && (
        <form onSubmit={handleReject} className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-4 shadow-sm">
          <h2 className="font-semibold text-red-900">Reject Handover (Vehicle #{rejectingHandover.vehicleId})</h2>
          <div className="space-y-2">
            <Label className="text-red-900">Rejection Reason / Notes</Label>
            <Input
              required
              placeholder="Why are you rejecting this handover?..."
              value={receiverNotes}
              onChange={(e) => setReceiverNotes(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="destructive" disabled={isSaving}>
              {isSaving ? "Rejecting..." : "Confirm Reject"}
            </Button>
            <Button type="button" variant="outline" onClick={() => { setRejectingHandover(null); setReceiverNotes(""); }} disabled={isSaving}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-3">
          {locale === 'ar' ? 'طلبات الاستلام المعلقة' : 'Pending Handovers'}
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          {isLoading && <p className="text-slate-500">Loading pending handovers...</p>}
          {!isLoading && handovers.length === 0 && (
            <div className="col-span-2 rounded-lg border border-dashed border-slate-300 p-8 text-center text-slate-500 bg-slate-50/50">
              {locale === 'ar' ? 'لا توجد طلبات معلقة لنقل العهدة حالياً.' : 'No pending vehicle handovers.'}
            </div>
          )}
          {handovers.map((item) => (
            <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <h3 className="font-bold text-slate-900">
                    {item.vehicle?.brand} {item.vehicle?.model}
                  </h3>
                  <p className="text-xs text-slate-500">Plate: {item.vehicle?.plateNumber}</p>
                </div>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  Pending
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm text-slate-600">
                <div>
                  <span className="font-medium text-slate-700">Sender: </span>
                  {item.handedOverBy?.name || `User #${item.handedOverById}`}
                </div>
                <div>
                  <span className="font-medium text-slate-700">Odometer: </span>
                  {item.odometerReading} km
                </div>
                <div>
                  <span className="font-medium text-slate-700">Fuel Level: </span>
                  {item.fuelLevel}%
                </div>
                <div>
                  <span className="font-medium text-slate-700">Time: </span>
                  {new Date(item.handedOverAt).toLocaleString()}
                </div>
              </div>

              {item.receiverNotes && (
                <div className="rounded bg-slate-50 p-2 text-xs text-slate-500">
                  <strong>Sender Notes:</strong> {item.receiverNotes}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button size="sm" onClick={() => { setAcceptingHandover(item); setRejectingHandover(null); setReceiverNotes(""); }}>
                  Accept
                </Button>
                <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => { setRejectingHandover(item); setAcceptingHandover(null); setReceiverNotes(""); }}>
                  Reject
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {handoverVehicle && (
        <Dialog open={true} onOpenChange={() => setHandoverVehicle(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {locale === 'ar' ? `تسليم السيارة لمندوب آخر` : `Handover Vehicle`}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleHandoverSubmit} className="space-y-4">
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
                  value={senderNotes}
                  onChange={(e) => setSenderNotes(e.target.value)}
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
                <Button type="submit" disabled={isHandingOver || !toUserId}>
                  {isHandingOver ? (locale === 'ar' ? 'جاري الإرسال...' : 'Sending...') : (locale === 'ar' ? 'إرسال طلب التسليم' : 'Send Handover Request')}
                </Button>
                <Button type="button" variant="outline" onClick={() => setHandoverVehicle(null)} disabled={isHandingOver}>
                  {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}
