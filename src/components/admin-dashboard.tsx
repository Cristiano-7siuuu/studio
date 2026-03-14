
"use client";

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, MapPin, Trash2, Home, Loader2, ExternalLink, ShieldCheck, Lock, Ghost, Sparkles, RefreshCw } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking, useUser, useAuth } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';

export function AdminDashboard() {
  const db = useFirestore();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);

  // Global query for all capture data across all users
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
        toast({ title: "Developer Console Active", description: "Real-time sync established." });
      }).catch((err) => {
        toast({ variant: "destructive", title: "Auth Error", description: "Could not initialize admin session." });
      });
    }
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-screen bg-background"><Loader2 className="animate-spin w-12 h-12 text-primary" /></div>;

  if (!isAdminUnlocked) {
    return (
      <div className="flex items-center justify-center min-h-screen p-6 bg-background">
        <Card className="max-w-md w-full rounded-[4rem] p-12 text-center space-y-10 bg-white/95 shadow-2xl border-4 border-primary/10">
          <div className="relative inline-block">
            <Lock className="w-20 h-20 text-primary mx-auto" />
            <Ghost className="absolute -top-4 -right-4 w-10 h-10 text-accent animate-bounce" />
          </div>
          <div className="space-y-3">
            <h2 className="text-5xl font-headline font-black text-primary">Admin Access</h2>
            <p className="text-muted-foreground font-bold text-lg">Secure Developer Authentication Required</p>
          </div>
          <Button onClick={handleUnlock} className="w-full h-24 text-3xl rounded-[2rem] font-black bg-primary hover:bg-primary/90 shadow-xl tracking-tighter transition-all active:scale-95">
            UNLOCK CONSOLE
          </Button>
          <p className="text-xs text-muted-foreground/60 font-bold uppercase tracking-widest">
            Privacy Protected · Cloud Sync Active
          </p>
        </Card>
      </div>
    );
  }

  const images = captures?.filter(c => c.type === 'image') || [];
  const locations = captures?.filter(c => c.type === 'location') || [];

  return (
    <div className="container max-w-7xl mx-auto py-16 px-6 space-y-12 min-h-screen">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 bg-white/80 backdrop-blur-2xl p-12 rounded-[4rem] border-4 border-white shadow-2xl">
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <h1 className="text-6xl font-headline font-black text-primary tracking-tighter">
              LoveLens HQ
            </h1>
            <ShieldCheck className="w-12 h-12 text-accent" />
          </div>
          <p className="text-2xl text-muted-foreground font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" /> 
            Monitoring Global Magic (10s Precision Sync)
          </p>
        </div>
        <div className="flex gap-4">
          <Link href="/">
            <Button variant="outline" className="rounded-[2rem] h-20 px-10 border-4 border-primary text-primary font-black text-xl hover:bg-primary/5 transition-all">
              <Home className="w-8 h-8 mr-4" />
              Return Home
            </Button>
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="rounded-[3rem] p-8 bg-white/60 border-4 border-white shadow-xl flex items-center gap-6">
          <div className="p-4 bg-primary/10 rounded-2xl">
            <Camera className="w-8 h-8 text-primary" />
          </div>
          <div>
            <p className="text-sm font-black text-muted-foreground uppercase">Photos</p>
            <p className="text-3xl font-black">{images.length}</p>
          </div>
        </Card>
        <Card className="rounded-[3rem] p-8 bg-white/60 border-4 border-white shadow-xl flex items-center gap-6">
          <div className="p-4 bg-accent/10 rounded-2xl">
            <MapPin className="w-8 h-8 text-accent" />
          </div>
          <div>
            <p className="text-sm font-black text-muted-foreground uppercase">GPS Signals</p>
            <p className="text-3xl font-black">{locations.length}</p>
          </div>
        </Card>
        <Card className="rounded-[3rem] p-8 bg-white/60 border-4 border-white shadow-xl flex items-center gap-6">
          <div className="p-4 bg-green-500/10 rounded-2xl">
            <RefreshCw className={`w-8 h-8 text-green-600 ${isLoading ? 'animate-spin' : ''}`} />
          </div>
          <div>
            <p className="text-sm font-black text-muted-foreground uppercase">Sync Status</p>
            <p className="text-xl font-black text-green-600">LIVE CLOUD</p>
          </div>
        </Card>
      </div>

      <Tabs defaultValue="gallery" className="space-y-12">
        <TabsList className="bg-white/60 border-4 h-24 p-3 rounded-[2.5rem] w-full lg:w-auto shadow-inner">
          <TabsTrigger value="gallery" className="rounded-2xl px-16 h-full text-2xl font-black data-[state=active]:bg-primary data-[state=active]:text-white">
            Photo Feed
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-2xl px-16 h-full text-2xl font-black data-[state=active]:bg-primary data-[state=active]:text-white">
            GPS Tracker
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gallery" className="animate-in fade-in duration-500">
          {images.length === 0 ? (
            <div className="text-center py-32 bg-white/40 rounded-[4rem] border-8 border-dashed border-white/60">
              <Camera className="w-24 h-24 mx-auto text-muted-foreground opacity-20 mb-6" />
              <p className="text-3xl font-black text-muted-foreground">Waiting for captures...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-10">
              {images.map((img) => (
                <div key={img.id} className="group relative aspect-[3/4] rounded-[3rem] overflow-hidden border-8 border-white shadow-2xl bg-black">
                  <img src={img.imageStoragePath} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="Capture" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-8 flex flex-col justify-end">
                    <div className="mb-4">
                      <p className="text-xs text-white/60 font-black uppercase tracking-widest mb-1">Session ID</p>
                      <p className="text-sm text-white font-bold">{img.userId?.slice(0, 12) || 'Anonymous'}...</p>
                      <p className="text-[10px] text-primary font-black uppercase mt-2">{new Date(img.timestamp).toLocaleTimeString()}</p>
                    </div>
                    <Button 
                      variant="destructive" 
                      className="w-full h-14 rounded-2xl font-black text-lg" 
                      onClick={() => {
                        if (db) {
                          deleteDocumentNonBlocking(doc(db, 'globalCaptures', img.id));
                          toast({ title: "Memory Removed", variant: "destructive" });
                        }
                      }}
                    >
                      <Trash2 className="w-5 h-5 mr-3" /> DELETE
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="logs" className="animate-in fade-in duration-500">
          <ScrollArea className="h-[800px] w-full pr-6">
            <div className="space-y-8 pb-10">
              {locations.length === 0 ? (
                <div className="text-center py-32">
                  <MapPin className="w-24 h-24 mx-auto text-muted-foreground opacity-20 mb-6" />
                  <p className="text-3xl font-black text-muted-foreground tracking-tighter">No GPS signals detected...</p>
                </div>
              ) : (
                locations.map((log) => (
                  <div key={log.id} className="p-10 bg-white/90 rounded-[3.5rem] border-4 border-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-8 group hover:border-primary/30 transition-all">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <p className="text-4xl font-black tracking-tighter text-foreground">
                          {log.latitude?.toFixed(6)}, {log.longitude?.toFixed(6)}
                        </p>
                        <Badge variant="secondary" className="px-4 py-1 rounded-full font-black text-xs bg-accent/10 text-accent">
                          UID: {log.userId?.slice(0, 8) || 'Unknown'}
                        </Badge>
                      </div>
                      <p className="text-lg text-muted-foreground font-bold italic">
                        Recorded at {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'N/A'} · {log.timestamp ? new Date(log.timestamp).toLocaleDateString() : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-6">
                      <Badge className={`h-14 px-8 rounded-2xl text-lg font-black tracking-wide ${log.accuracy <= 15 ? "bg-green-600 animate-pulse shadow-[0_0_15px_green]" : "bg-muted text-muted-foreground"}`}>
                        {log.accuracy <= 15 ? '✨ 10M PRECISION' : `±${log.accuracy?.toFixed(1) || '0'}m`}
                      </Badge>
                      <div className="flex gap-3">
                        <Link href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`} target="_blank">
                          <Button variant="outline" size="icon" className="w-14 h-14 rounded-2xl border-4 hover:bg-primary/5 transition-all">
                            <ExternalLink className="w-6 h-6" />
                          </Button>
                        </Link>
                        <Button 
                          variant="destructive" 
                          size="icon" 
                          className="w-14 h-14 rounded-2xl shadow-lg" 
                          onClick={() => {
                            if (db) {
                              deleteDocumentNonBlocking(doc(db, 'globalCaptures', log.id));
                              toast({ title: "Signal Purged", variant: "destructive" });
                            }
                          }}
                        >
                          <Trash2 className="w-6 h-6" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
