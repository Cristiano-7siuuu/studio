"use client";

import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Camera, MapPin, BrainCircuit, RefreshCw, Calendar, Trash2, Home, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { summarizeLocationActivity } from '@/ai/flows/summarize-location-activity';

type CapturedImage = {
  url: string;
  timestamp: string;
};

type LocationData = {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
};

export function AdminDashboard() {
  const [images, setImages] = useState<CapturedImage[]>([]);
  const [locationLogs, setLocationLogs] = useState<LocationData[]>([]);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  const loadData = () => {
    setIsRefreshing(true);
    const storedImages = JSON.parse(localStorage.getItem('captured_images') || '[]');
    const storedHistory = JSON.parse(localStorage.getItem('location_history') || '[]');
    const lastLocation = localStorage.getItem('last_known_location');
    
    const combinedHistory = [...storedHistory];
    if (lastLocation && !combinedHistory.find(h => h.timestamp === JSON.parse(lastLocation).timestamp)) {
      combinedHistory.push(JSON.parse(lastLocation));
    }
    
    setImages([...storedImages].reverse());
    setLocationLogs(combinedHistory.reverse());
    
    setTimeout(() => setIsRefreshing(false), 500);
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // Auto refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const handleClearData = () => {
    localStorage.removeItem('captured_images');
    localStorage.removeItem('last_known_location');
    localStorage.removeItem('location_history');
    setImages([]);
    setLocationLogs([]);
    setAiReport(null);
    toast({ title: "Data Cleared", description: "All local session data has been reset." });
  };

  const handleGenerateReport = async () => {
    if (locationLogs.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "Need location data to generate a report." });
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await summarizeLocationActivity({
        geolocationData: locationLogs.map(log => ({
          latitude: log.latitude,
          longitude: log.longitude,
          accuracy: log.accuracy,
          timestamp: log.timestamp
        }))
      });
      setAiReport(result);
      toast({ title: "Report Ready!", description: "AI has analyzed the movement patterns." });
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "Failed to generate AI report." });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-2">
            LoveLens Control Center <span className="text-sm bg-accent text-white px-2 py-0.5 rounded-full font-normal">Admin</span>
          </h1>
          <p className="text-muted-foreground font-body">Monitoring active romantic filters and location safety.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/">
            <Button variant="outline" size="sm">
              <Home className="w-4 h-4 mr-2" />
              Home
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={loadData} disabled={isRefreshing}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="destructive" size="sm" onClick={handleClearData}>
            <Trash2 className="w-4 h-4 mr-2" />
            Clear
          </Button>
        </div>
      </header>

      <Tabs defaultValue="gallery" className="space-y-6">
        <TabsList className="bg-white/50 border h-12 p-1 rounded-xl">
          <TabsTrigger value="gallery" className="rounded-lg px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Camera className="w-4 h-4 mr-2" /> Gallery
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-lg px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <MapPin className="w-4 h-4 mr-2" /> Location Logs
          </TabsTrigger>
          <TabsTrigger value="ai" className="rounded-lg px-6 data-[state=active]:bg-primary data-[state=active]:text-white">
            <BrainCircuit className="w-4 h-4 mr-2" /> AI Summary
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gallery">
          <Card className="border-none shadow-xl bg-white/70 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-accent flex items-center gap-2">
                Captured Moments ({images.length})
              </CardTitle>
              <CardDescription>Periodic camera captures from the connected device.</CardDescription>
            </CardHeader>
            <CardContent>
              {images.length === 0 ? (
                <div className="py-20 text-center text-muted-foreground border-2 border-dashed rounded-3xl">
                  <Camera className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>No images captured yet. Ensure the filter is active.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {images.map((img, idx) => (
                    <div key={idx} className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-muted border shadow-sm hover:shadow-md transition-all">
                      <img src={img.url} className="w-full h-full object-cover" alt={`Capture ${idx}`} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                        <span className="text-[10px] text-white font-mono">
                          {new Date(img.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card className="border-none shadow-xl bg-white/70 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-accent">Live Geolocation Feed</CardTitle>
              <CardDescription>Real-time tracking of coordinates and movement.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px] w-full pr-4">
                <div className="space-y-2">
                  {locationLogs.length === 0 ? (
                    <p className="text-center py-10 text-muted-foreground italic">Waiting for signal... 📡</p>
                  ) : (
                    locationLogs.map((log, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl border border-secondary/50">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                            <MapPin className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-sm font-bold font-headline">Lat: {log.latitude.toFixed(6)}, Lng: {log.longitude.toFixed(6)}</p>
                            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {new Date(log.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded-full border">
                            ±{log.accuracy.toFixed(0)}m
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai">
          <Card className="border-none shadow-xl bg-white/70 backdrop-blur-md overflow-hidden">
            <CardHeader className="bg-primary/10 border-b">
              <CardTitle className="text-primary flex items-center gap-2">
                <BrainCircuit className="w-6 h-6" /> AI-Powered Activity Report
              </CardTitle>
              <CardDescription>Advanced movement pattern analysis using the gathered data points.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {!aiReport && !isAnalyzing && (
                <div className="text-center py-10">
                  <Button 
                    onClick={handleGenerateReport} 
                    className="h-16 px-10 text-lg rounded-2xl shadow-lg bg-primary hover:bg-primary/90"
                    disabled={locationLogs.length === 0}
                  >
                    Generate Pattern Summary 🔮
                  </Button>
                  <p className="mt-4 text-sm text-muted-foreground">Uses AI to identify frequently visited places and routines.</p>
                </div>
              )}

              {isAnalyzing && (
                <div className="flex flex-col items-center py-12 space-y-4">
                  <div className="relative">
                    <BrainCircuit className="w-16 h-16 text-primary animate-pulse" />
                    <Loader2 className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-accent animate-spin" />
                  </div>
                  <p className="text-primary font-bold animate-bounce-love">AI is calculating heartbeats and pathways...</p>
                </div>
              )}

              {aiReport && (
                <div className="animate-in fade-in zoom-in-95 duration-500">
                  <div className="p-6 bg-white rounded-3xl border shadow-inner font-body leading-relaxed whitespace-pre-wrap">
                    {aiReport}
                  </div>
                  <div className="mt-6 flex justify-center">
                    <Button variant="outline" onClick={() => setAiReport(null)}>
                      Re-run Analysis
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
