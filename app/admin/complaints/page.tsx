"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader as Loader2, MessageSquare, Trash2, CircleCheck as CheckCircle2, CircleAlert as AlertCircle } from "lucide-react";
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

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const response = await fetch("/api/complaints", { credentials: "include" });
        if (!response.ok) throw new Error("Failed to fetch");
        const data = await response.json();
        setComplaints(data.complaints || []);
      } catch (error) {
        toast.error("Failed to load complaints");
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this complaint?")) return;
    try {
      await fetch(`/api/complaints/${id}`, { method: "DELETE", credentials: "include" });
      setComplaints(complaints.filter((c) => c.id !== id));
      toast.success("Complaint deleted");
    } catch (error) {
      toast.error("Failed to delete complaint");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-cream-100">Complaints & Feedback</h1>
          <p className="text-cream-300 mt-2">Manage guest complaints and contact submissions</p>
        </div>

        {complaints.length > 0 ? (
          <div className="grid gap-4">
            {complaints.map((complaint) => (
              <Card key={complaint.id} className="bg-brown-900 border-brown-800">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <MessageSquare className="h-5 w-5 text-gold-500" />
                        <h3 className="text-lg font-semibold text-cream-100">{complaint.subject}</h3>
                        {complaint.status === "resolved" ? (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                            <CheckCircle2 className="w-3 h-3" /> Resolved
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                            <AlertCircle className="w-3 h-3" /> Unresolved
                          </span>
                        )}
                      </div>
                      <p className="text-cream-300 text-sm">From: {complaint.firstName} {complaint.lastName} ({complaint.email})</p>
                      <p className="text-cream-100 mt-2">{complaint.message}</p>
                      {complaint.responses && complaint.responses.length > 0 && (
                        <p className="text-gold-400 text-xs mt-1">{complaint.responses.length} response{complaint.responses.length > 1 ? "s" : ""} sent</p>
                      )}
                      <p className="text-cream-500 text-xs">{new Date(complaint.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link href={`/admin/complaints/${complaint.id}`}>
                      <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600">View Details</Button>
                    </Link>
                    <Button onClick={() => handleDelete(complaint.id)} variant="destructive" size="sm" className="flex items-center gap-1">
                      <Trash2 className="w-4 h-4" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg">No complaints yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
