"use client";

import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, MapPin, BrainCircuit, Trash2, Home, Loader2, ExternalLink, Copy, Check, Lock, ShieldCheck } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { summarizeLocationActivity } from '@/ai/flows/summarize-location-activity';
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useUser, useAuth } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';

export function AdminDashboard() {
  const db = useFirestore();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const imagesQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'adminUsers', user.uid, 'trackingSessions', 'global-session', 'imageCaptures'),
      orderBy('createdAt', 'desc')
    );
  }, [db, user]);

  const locationQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'adminUsers', user.uid, 'trackingSessions', 'global-session', 'geolocationEvents'),
      orderBy('createdAt', 'desc')
    );
  }, [db, user]);

  const { data: images, isLoading: imagesLoading } = useCollection(imagesQuery);
  const { data: locations, isLoading: locationsLoading } = useCollection(locationQuery);

  const handleInitialize = () => {
    if (auth) {
      signInAnonymously(auth).then(() => {
        toast({ title: "Developer ID Assigned" });
      });
    }
  };

  const handleCopyLink = () => {
    if (!user) return;
    const shareUrl = `${window.location.origin}/?adminId=${user.uid}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({ title: "Precision Link Copied!" });
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="animate-spin" /></div>;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full rounded-[3rem] p-10 text-center space-y-8 bg-white/90 shadow-2xl">
          <Lock className="w-12 h-12 text-primary mx-auto" />
          <h2 className="text-4xl font-headline font-bold text-primary">Admin Console</h2>
          <Button onClick={handleInitialize} className="w-full h-20 text-2xl rounded-2xl font-black bg-primary">
            UNLOCK CONSOLE
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto py-12 px-4 space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-8 bg-white/70 p-10 rounded-[3rem] border-2 shadow-2xl">
        <div className="space-y-2">
          <h1 className="text-5xl font-headline font-bold text-primary flex items-center gap-4">
            LoveLens Dashboard <ShieldCheck className="w-10 h-10 text-accent" />
          </h1>
          <p className="text-xl text-muted-foreground font-medium">Monitoring 10m precision signals</p>
        </div>
        <div className="flex gap-4">
          <Button onClick={handleCopyLink} className="rounded-2xl h-16 px-8 bg-primary text-white font-black text-lg">
            {copied ? <Check className="w-6 h-6 mr-3" /> : <Copy className="w-6 h-6 mr-3" />}
            Copy Precision Link
          </Button>
        </div>
      </header>

      <Tabs defaultValue="gallery" className="space-y-10">
        <TabsList className="bg-white/50 border-2 h-20 p-2 rounded-[2rem] w-full md:w-auto shadow-inner">
          <TabsTrigger value="gallery" className="rounded-xl px-12 h-full text-xl font-bold data-[state=active]:bg-primary">
            Captures ({images?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-xl px-12 h-full text-xl font-bold data-[state=active]:bg-primary">
            GPS Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gallery">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
            {images?.map((img) => (
              <div key={img.id} className="relative aspect-[3/4] rounded-[2rem] overflow-hidden border-4 border-white shadow-xl">
                <img src={img.imageStoragePath} className="w-full h-full object-cover" alt="Capture" />
                <div className="absolute bottom-2 right-2">
                  <Button variant="destructive" size="sm" onClick={() => deleteDocumentNonBlocking(doc(db!, img.path))}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="logs">
          <ScrollArea className="h-[700px] w-full pr-8">
            <div className="space-y-6">
              {locations?.map((log) => (
                <div key={log.id} className="p-8 bg-white/80 rounded-[2.5rem] border-4 border-white shadow-lg flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-black">{log.latitude.toFixed(6)}, {log.longitude.toFixed(6)}</p>
                    <p className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge className={log.accuracy <= 15 ? "bg-green-600" : ""}>
                      {log.accuracy <= 15 ? '✨ 10M PRECISION' : `±${log.accuracy.toFixed(1)}m`}
                    </Badge>
                    <Link href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`} target="_blank">
                      <Button variant="outline" size="icon"><ExternalLink /></Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
