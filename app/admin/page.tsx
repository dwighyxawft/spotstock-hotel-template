"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Shield, Users, Settings } from "lucide-react";

export default function AdminGetStarted() {
  return (
    <div className="min-h-screen bg-brown-950 flex items-center justify-center">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-bold text-cream-100 mb-6">
            De Crab Hotel & Suites
          </h1>
          <p className="text-xl text-cream-300 mb-8 max-w-2xl mx-auto">
            Manage your hotel operations efficiently with our comprehensive admin
            dashboard
          </p>
          <Link href="/admin/login">
            <Button
              size="lg"
              className="text-lg px-8 py-3 bg-gold-500 hover:bg-gold-600 text-white"
            >
              Get Started <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <Card className="text-center hover:shadow-lg transition-shadow bg-brown-900 border-brown-800">
            <CardHeader>
              <Shield className="h-12 w-12 text-gold-500 mx-auto mb-4" />
              <CardTitle className="text-cream-100">Secure Access</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-cream-300">
                Role-based authentication system ensuring secure access to hotel
                management features
              </p>
            </CardContent>
          </Card>
          <Card className="text-center hover:shadow-lg transition-shadow bg-brown-900 border-brown-800">
            <CardHeader>
              <Users className="h-12 w-12 text-gold-500 mx-auto mb-4" />
              <CardTitle className="text-cream-100">Complete Management</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-cream-300">
                Manage booking requests, reservations, customers, menu, drinks
                and customer complaints all in one place
              </p>
            </CardContent>
          </Card>
          <Card className="text-center hover:shadow-lg transition-shadow bg-brown-900 border-brown-800">
            <CardHeader>
              <Settings className="h-12 w-12 text-gold-500 mx-auto mb-4" />
              <CardTitle className="text-cream-100">Easy Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-cream-300">
                Run a system check, manage menu, drinks and complaints with an
                intuitive interface
              </p>
            </CardContent>
          </Card>
        </div>
        <div className="text-center mt-16">
          <p className="text-cream-300 mb-4">
            Ready to manage your hotel?
          </p>
          <Link href="/admin/login">
            <Button
              variant="outline"
              size="lg"
              className="border-gold-500 text-gold-500 hover:bg-gold-500 hover:text-white"
            >
              Access Admin Panel
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
