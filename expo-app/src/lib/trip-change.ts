import { supabase } from "@/lib/supabase";

export type TripChangeDecision = "approved" | "rejected";

export async function finalizeApprovedTripChange(proposalId: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke("auto-taxi-pricing", {
    body: { action: "finalizeChange", proposalId },
  });
  if (error) throw error;
  if (!data?.success) throw new Error(data?.error || "تعذّر اعتماد تعديل الرحلة.");
}

export async function respondToTripChangeProposal(
  proposalId: string,
  decision: TripChangeDecision,
  reason?: string,
): Promise<void> {
  const { data, error } = await (supabase as any).rpc("respond_trip_change_proposal", {
    _proposal_id: proposalId,
    _decision: decision,
    _reason: reason ?? null,
  });
  if (error) throw error;
  if (data !== true) throw new Error("انتهت صلاحية طلب التعديل أو لم يعد متاحاً.");
  if (decision === "approved") await finalizeApprovedTripChange(proposalId);
}
