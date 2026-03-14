"use client";

import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, MapPin, BrainCircuit, Trash2, Home, Loader2, ExternalLink, ShieldCheck, Lock, Ghost } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useUser, useAuth } from '@/firebase';
import { collection, query, orderBy, doc, where } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';

export function AdminDashboard() {
  const db = useFirestore();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);

  // Global query for all user data
  const capturesQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(
      collection(db, 'globalCaptures'),
      orderBy('createdAt', 'desc')
    );
  }, [db]);

  const { data: captures, isLoading } = useCollection(capturesQuery);

  const handleUnlock = () => {
    if (auth) {
      signInAnonymously(auth).then(() => {
        setIsAdminUnlocked(true);
        toast({ title: "Console Unlocked", description: "You are now in Developer Mode." });
      });
    }
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="animate-spin w-10 h-10 text-primary" /></div>;

  if (!isAdminUnlocked) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4 bg-background">
        <Card className="max-w-md w-full rounded-[3rem] p-10 text-center space-y-8 bg-white/90 shadow-2xl border-4 border-primary/20">
          <div className="relative inline-block">
            <Lock className="w-16 h-16 text-primary mx-auto" />
            <Ghost className="absolute -top-2 -right-2 w-8 h-8 text-accent animate-bounce" />
          </div>
          <div className="space-y-2">
            <h2 className="text-4xl font-headline font-bold text-primary">Developer Portal</h2>
            <p className="text-muted-foreground">Access restricted to site owner only.</p>
          </div>
          <Button onClick={handleUnlock} className="w-full h-20 text-2xl rounded-2xl font-black bg-primary hover:bg-primary/90 shadow-xl">
            ENTER CONSOLE
          </Button>
        </Card>
      </div>
    );
  }

  const images = captures?.filter(c => c.type === 'image') || [];
  const locations = captures?.filter(c => c.type === 'location') || [];

  return (
    <div className="container max-w-6xl mx-auto py-12 px-4 space-y-10 min-h-screen">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-8 bg-white/70 backdrop-blur-xl p-10 rounded-[3rem] border-4 border-white shadow-2xl">
        <div className="space-y-2">
          <h1 className="text-5xl font-headline font-bold text-primary flex items-center gap-4">
            LoveLens Admin <ShieldCheck className="w-10 h-10 text-accent" />
          </h1>
          <p className="text-xl text-muted-foreground font-medium">Monitoring global precision signals (10s sync)</p>
        </div>
        <div className="flex gap-4">
          <Link href="/">
            <Button variant="outline" className="rounded-2xl h-16 px-8 border-2 border-primary text-primary font-black text-lg">
              <Home className="w-6 h-6 mr-3" />
              View Site
            </Button>
          </Link>
        </div>
      </header>

      <Tabs defaultValue="gallery" className="space-y-10">
        <TabsList className="bg-white/50 border-2 h-20 p-2 rounded-[2rem] w-full md:w-auto shadow-inner">
          <TabsTrigger value="gallery" className="rounded-xl px-12 h-full text-xl font-bold data-[state=active]:bg-primary">
            Capture Gallery ({images.length})
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-xl px-12 h-full text-xl font-bold data-[state=active]:bg-primary">
            Precision GPS Logs ({locations.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gallery">
          {images.length === 0 ? (
            <div className="text-center py-20 bg-white/40 rounded-[3rem] border-4 border-dashed">
              <Camera className="w-20 h-20 mx-auto text-muted-foreground opacity-20 mb-4" />
              <p className="text-2xl font-bold text-muted-foreground">No photos captured yet...</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
              {images.map((img) => (
                <div key={img.id} className="group relative aspect-[3/4] rounded-[2rem] overflow-hidden border-4 border-white shadow-xl bg-black">
                  <img src={img.imageStoragePath} className="w-full h-full object-cover transition transform group-hover:scale-110" alt="Capture" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                    <p className="text-[10px] text-white font-bold mb-2">User: {img.userId.slice(0, 8)}...</p>
                    <Button variant="destructive" size="sm" className="w-full rounded-xl" onClick={() => deleteDocumentNonBlocking(doc(db!, 'globalCaptures', img.id))}>
                      <Trash2 className="w-4 h-4 mr-2" /> Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="logs">
          <ScrollArea className="h-[700px] w-full pr-8">
            <div className="space-y-6">
              {locations.length === 0 && (
                <div className="text-center py-20">
                  <MapPin className="w-20 h-20 mx-auto text-muted-foreground opacity-20 mb-4" />
                  <p className="text-2xl font-bold text-muted-foreground">No GPS signals detected...</p>
                </div>
              )}
              {locations.map((log) => (
                <div key={log.id} className="p-8 bg-white/80 rounded-[2.5rem] border-4 border-white shadow-lg flex items-center justify-between group hover:border-primary/20 transition-all">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-black">{log.latitude.toFixed(6)}, {log.longitude.toFixed(6)}</p>
                      <Badge variant="outline" className="text-[10px]">UID: {log.userId.slice(0, 5)}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge className={log.accuracy <= 15 ? "bg-green-600 animate-pulse" : "bg-muted text-muted-foreground"}>
                      {log.accuracy <= 15 ? '✨ 10M PRECISION' : `±${log.accuracy.toFixed(1)}m`}
                    </Badge>
                    <div className="flex gap-2">
                      <Link href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`} target="_blank">
                        <Button variant="outline" size="icon" className="rounded-xl border-2"><ExternalLink className="w-5 h-5" /></Button>
                      </Link>
                      <Button variant="destructive" size="icon" className="rounded-xl" onClick={() => deleteDocumentNonBlocking(doc(db!, 'globalCaptures', log.id))}>
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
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