"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader as Loader2, ShieldCheck, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

export default function SystemCheckPage() {
  const [checks, setChecks] = useState<CheckResult[] | null>(null);
  const [running, setRunning] = useState(false);

  const runChecks = async () => {
    setRunning(true);
    try {
      const res = await fetch("/api/system-check", { method: "POST", credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setChecks(data.checks || []);
    } catch {
      toast.error("Failed to run checks");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-4xl font-bold text-cream-100">System check</h1>
          <p className="text-cream-300 mt-2 text-sm md:text-base">
            Nothing runs automatically. Press the button to check the environment, database, hotel system and email setup. No secrets are ever shown.
          </p>
        </div>

        <Button
          onClick={runChecks}
          disabled={running}
          className="bg-gold-500 text-brown-950 hover:bg-gold-600 w-fit"
        >
          {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
          Run checks
        </Button>

        {checks && (
          <div className="bg-brown-900 border border-brown-800 rounded-xl divide-y divide-brown-800">
            {checks.map((c) => (
              <div key={c.name} className="flex items-start gap-3 p-4">
                {c.pass ? (
                  <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-cream-100 text-sm font-medium">{c.name}</p>
                  <p className="text-cream-400 text-xs break-words">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
