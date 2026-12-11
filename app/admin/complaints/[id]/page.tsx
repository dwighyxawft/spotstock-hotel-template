"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader as Loader2, ArrowLeft, MessageSquare, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, Send } from "lucide-react";
import { toast } from "sonner";

interface Complaint {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  responses: string[];
  createdAt: string;
}

export default function ComplaintDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [response, setResponse] = useState("");
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const fetchComplaint = async () => {
      try {
        const res = await fetch(`/api/complaints/${id}`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setComplaint(data.complaint);
      } catch (error) {
        toast.error("Failed to load complaint");
      } finally {
        setLoading(false);
      }
    };
    fetchComplaint();
  }, [id]);

  const handleRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch(`/api/complaints/response/${id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response }),
      });
      if (!res.ok) throw new Error("Failed to send response");
      toast.success("Response sent");
      setResponse("");
      const refreshed = await fetch(`/api/complaints/${id}`, { credentials: "include" });
      const data = await refreshed.json();
      setComplaint(data.complaint);
    } catch (error) {
      toast.error("Failed to send response");
    } finally {
      setSending(false);
    }
  };

  const toggleStatus = async () => {
    if (!complaint) return;
    setUpdatingStatus(true);
    const newStatus = complaint.status === "resolved" ? "unresolved" : "resolved";
    try {
      const res = await fetch(`/api/complaints/status/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      toast.success(`Complaint marked as ${newStatus}`);
      const refreshed = await fetch(`/api/complaints/${id}`, { credentials: "include" });
      const data = await refreshed.json();
      setComplaint(data.complaint);
    } catch (error) {
      toast.error("Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="min-h-screen bg-brown-950 p-8">
        <p className="text-cream-300">Complaint not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="space-y-8 max-w-3xl">
        <div className="flex items-center gap-4">
          <Link href="/admin/complaints">
            <Button variant="ghost" className="text-gold-500"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div>
            <h1 className="text-4xl font-bold text-cream-100">Complaint Details</h1>
          </div>
        </div>

        <Card className="bg-brown-900 border-brown-800">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <MessageSquare className="h-6 w-6 text-gold-500" />
                <CardTitle className="text-cream-100">{complaint.subject.replace(/_/g, " ")}</CardTitle>
              </div>
              {complaint.status === "resolved" ? (
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                  <CheckCircle2 className="w-4 h-4" /> Resolved
                </span>
              ) : (
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                  <AlertCircle className="w-4 h-4" /> Unresolved
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-cream-300 text-sm">Guest</p><p className="text-cream-100 font-semibold">{complaint.firstName} {complaint.lastName}</p></div>
              <div><p className="text-cream-300 text-sm">Email</p><p className="text-cream-100">{complaint.email}</p></div>
            </div>
            <div><p className="text-cream-300 text-sm">Submitted</p><p className="text-cream-100">{new Date(complaint.createdAt).toLocaleDateString()}</p></div>
            <div className="bg-brown-950 rounded-lg p-4 border border-brown-800">
              <p className="text-cream-300 text-sm mb-2">Message:</p>
              <p className="text-cream-100">{complaint.message}</p>
            </div>
            <Button
              onClick={toggleStatus}
              disabled={updatingStatus}
              className={complaint.status === "resolved"
                ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/30"
                : "bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30"
              }
            >
              {updatingStatus ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Mark as {complaint.status === "resolved" ? "Unresolved" : "Resolved"}
            </Button>
          </CardContent>
        </Card>

        {/* Response History */}
        {complaint.responses && complaint.responses.length > 0 && (
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader><CardTitle className="text-cream-100">Response History ({complaint.responses.length})</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {complaint.responses.map((resp, idx) => (
                <div key={idx} className="bg-brown-950 rounded-lg p-4 border border-brown-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Send className="w-4 h-4 text-gold-500" />
                    <span className="text-gold-400 text-sm font-medium">Response #{idx + 1}</span>
                  </div>
                  <p className="text-cream-100">{resp}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="bg-brown-900 border-brown-800">
          <CardHeader><CardTitle className="text-cream-100">Send Response</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleRespond} className="space-y-4">
              <textarea value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Type your response..." required className="w-full bg-brown-950 border border-brown-800 text-cream-100 rounded p-3 min-h-[120px]" />
              <Button type="submit" disabled={sending} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
                {sending ? "Sending..." : "Send Response"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
