"use client";

import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, MapPin, BrainCircuit, RefreshCw, Calendar, Trash2, Home, Loader2, ExternalLink, Copy, Check, Lock, ShieldCheck } from 'lucide-react';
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

  // DYNAMICALLY SCOPED QUERIES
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
        toast({ title: "Developer Mode Active", description: "Your private tracking link is ready." });
      });
    }
  };

  const handleDeleteImage = (id: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'adminUsers', user.uid, 'trackingSessions', 'global-session', 'imageCaptures', id);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Deleted", description: "Image record purged." });
  };

  const handleDeleteLocation = (id: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'adminUsers', user.uid, 'trackingSessions', 'global-session', 'geolocationEvents', id);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Purged", description: "Location signal removed." });
  };

  const handleCopyLink = () => {
    if (!user) return;
    const shareUrl = `${window.location.origin}/?adminId=${user.uid}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({ title: "10m Precision Link Copied!", description: "Send this to your friend to start tracking." });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGenerateReport = async () => {
    if (!locations || locations.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "Need movement patterns for analysis." });
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await summarizeLocationActivity({
        geolocationData: locations.map(log => ({
          latitude: log.latitude,
          longitude: log.longitude,
          accuracy: log.accuracy,
          timestamp: log.timestamp
        }))
      });
      setAiReport(result);
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "AI pattern synthesis failed." });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-16 h-16 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4 bg-background">
        <Card className="max-w-md w-full rounded-[3rem] border-none shadow-2xl p-10 text-center space-y-8 bg-white/90 backdrop-blur-xl">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto ring-8 ring-primary/5">
            <Lock className="w-12 h-12 text-primary" />
          </div>
          <div className="space-y-3">
            <h2 className="text-4xl font-headline font-bold text-primary">Admin Access</h2>
            <p className="text-muted-foreground text-lg">Initialize your private developer console to begin monitoring.</p>
          </div>
          <Button onClick={handleInitialize} className="w-full h-20 text-2xl rounded-2xl font-black shadow-xl bg-primary hover:bg-primary/90">
            UNLOCK CONSOLE
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto py-12 px-4 space-y-10 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-8 bg-white/70 backdrop-blur-2xl p-10 rounded-[3rem] border-2 border-white shadow-2xl">
        <div className="space-y-2">
          <h1 className="text-5xl font-headline font-bold text-primary flex items-center gap-4">
            LoveLens Console <ShieldCheck className="w-10 h-10 text-accent animate-pulse" />
          </h1>
          <p className="text-xl text-muted-foreground font-medium flex items-center gap-2">
            <MapPin className="w-5 h-5" /> Targeting 10m precision signals
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Button 
            onClick={handleCopyLink} 
            variant="default" 
            className="rounded-2xl h-16 px-8 bg-primary hover:bg-primary/90 text-white font-black text-lg shadow-lg transform active:scale-95 transition-all"
          >
            {copied ? <Check className="w-6 h-6 mr-3" /> : <Copy className="w-6 h-6 mr-3" />}
            Copy Precision Tracking Link
          </Button>
          <Link href="/">
            <Button variant="outline" className="rounded-2xl h-16 px-8 hover:bg-white text-lg font-bold border-2">
              <Home className="w-6 h-6 mr-3" /> View Public
            </Button>
          </Link>
        </div>
      </header>

      <Tabs defaultValue="gallery" className="space-y-10">
        <TabsList className="bg-white/50 border-2 border-white h-20 p-2 rounded-[2rem] w-full md:w-auto shadow-inner backdrop-blur-xl">
          <TabsTrigger value="gallery" className="rounded-xl px-12 h-full text-xl font-bold data-[state=active]:bg-primary data-[state=active]:text-white shadow-sm transition-all">
            <Camera className="w-6 h-6 mr-3" /> Visuals ({images?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-xl px-12 h-full text-xl font-bold data-[state=active]:bg-primary data-[state=active]:text-white shadow-sm transition-all">
            <MapPin className="w-6 h-6 mr-3" /> Precision GPS
          </TabsTrigger>
          <TabsTrigger value="ai" className="rounded-xl px-12 h-full text-xl font-bold data-[state=active]:bg-primary data-[state=active]:text-white shadow-sm transition-all">
            <BrainCircuit className="w-6 h-6 mr-3" /> AI Patterns
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gallery" className="animate-in fade-in slide-in-from-bottom-4">
          <Card className="border-none shadow-2xl bg-white/70 backdrop-blur-2xl rounded-[3rem] overflow-hidden p-4">
            <CardHeader className="p-8">
              <CardTitle className="text-4xl text-accent font-headline font-bold">Captured Moments</CardTitle>
              <CardDescription className="text-xl">Synced every 10 seconds from authorized lenses.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              {imagesLoading ? (
                <div className="flex justify-center py-32"><Loader2 className="w-16 h-16 text-primary animate-spin" /></div>
              ) : !images || images.length === 0 ? (
                <div className="py-32 text-center text-muted-foreground border-8 border-dashed border-white/50 rounded-[4rem] bg-white/30">
                  <Camera className="w-24 h-24 mx-auto mb-8 opacity-20" />
                  <p className="text-2xl font-black">No captures received yet.</p>
                  <p className="text-lg opacity-60">Send your precision link to start the stream.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
                  {images.map((img) => (
                    <div key={img.id} className="group relative aspect-[3/4] rounded-[2rem] overflow-hidden bg-muted border-4 border-white shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2">
                      <img src={img.imageStoragePath} className="w-full h-full object-cover" alt="Cloud Capture" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-6">
                        <span className="text-xs text-white/80 font-mono mb-4 bg-white/10 p-2 rounded-lg backdrop-blur-md">
                          {new Date(img.timestamp).toLocaleTimeString()}
                        </span>
                        <Button 
                          variant="destructive" 
                          size="lg" 
                          className="w-full rounded-xl font-black"
                          onClick={() => handleDeleteImage(img.id)}
                        >
                          <Trash2 className="w-5 h-5 mr-2" /> PURGE
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="animate-in fade-in slide-in-from-bottom-4">
          <Card className="border-none shadow-2xl bg-white/70 backdrop-blur-2xl rounded-[3rem] p-4">
            <CardHeader className="p-8">
              <CardTitle className="text-4xl text-accent font-headline font-bold">Precision Pathway</CardTitle>
              <CardDescription className="text-xl">Targeting ±10m accuracy with zero-cache fresh updates.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <ScrollArea className="h-[700px] w-full pr-8">
                <div className="space-y-6">
                  {locationsLoading ? (
                    <div className="flex justify-center py-20"><Loader2 className="w-12 h-12 text-primary animate-spin" /></div>
                  ) : !locations || locations.length === 0 ? (
                    <div className="text-center py-32 space-y-4">
                      <MapPin className="w-24 h-24 mx-auto text-primary opacity-10 animate-bounce" />
                      <p className="text-2xl font-bold text-muted-foreground italic">Waiting for precision signal... 🛰️</p>
                    </div>
                  ) : (
                    locations.map((log) => (
                      <div key={log.id} className="group flex flex-col md:flex-row md:items-center justify-between p-8 bg-white/80 rounded-[2.5rem] border-4 border-white shadow-lg hover:border-primary/20 transition-all">
                        <div className="flex items-center gap-6">
                          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transform group-hover:rotate-6 transition-transform ${log.accuracy <= 10 ? 'bg-green-500 text-white' : 'bg-primary text-white'}`}>
                            <MapPin className="w-8 h-8" />
                          </div>
                          <div>
                            <p className="text-2xl font-black font-headline text-foreground">
                              {log.latitude.toFixed(6)}, {log.longitude.toFixed(6)}
                            </p>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-2 font-bold uppercase tracking-wider">
                              <Calendar className="w-4 h-4" /> {new Date(log.timestamp).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-4 mt-6 md:mt-0">
                          <div className="flex items-center gap-3">
                            <Badge variant={log.accuracy <= 10 ? "default" : "outline"} className={`px-6 py-2 rounded-full text-sm font-black transition-all ${log.accuracy <= 10 ? "bg-green-600 shadow-[0_0_15px_rgba(22,163,74,0.4)]" : ""}`}>
                                {log.accuracy <= 10 ? '✨ 10M PRECISION' : `±${log.accuracy.toFixed(1)}m`}
                            </Badge>
                            <Link href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`} target="_blank">
                              <Button variant="ghost" size="icon" className="h-12 w-12 text-primary hover:bg-primary/10 rounded-2xl border-2 border-primary/10">
                                <ExternalLink className="w-6 h-6" />
                              </Button>
                            </Link>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-12 w-12 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-2xl border-2 border-transparent"
                                onClick={() => handleDeleteLocation(log.id)}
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
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="animate-in fade-in slide-in-from-bottom-4">
          <Card className="border-none shadow-2xl bg-white/70 backdrop-blur-2xl rounded-[3rem] overflow-hidden">
            <CardHeader className="bg-primary/5 p-10 border-b-4 border-white">
              <CardTitle className="text-4xl text-primary font-headline flex items-center gap-4">
                <BrainCircuit className="w-12 h-12" /> Intelligence Hub
              </CardTitle>
              <CardDescription className="text-xl font-medium">AI identifies significant patterns and locations from tracked pathways.</CardDescription>
            </CardHeader>
            <CardContent className="p-10 space-y-10">
              {!aiReport && !isAnalyzing && (
                <div className="text-center py-24 space-y-8 bg-white/40 rounded-[2.5rem] border-4 border-dashed border-white">
                  <div className="space-y-4">
                    <Button 
                        onClick={handleGenerateReport} 
                        className="h-24 px-16 text-3xl font-black rounded-[2rem] bg-primary text-white hover:bg-primary/90 shadow-2xl transition-all hover:scale-[1.05] active:scale-95"
                        disabled={!locations || locations.length === 0}
                    >
                        Synthesize Patterns 🔮
                    </Button>
                    <p className="text-lg text-muted-foreground font-bold uppercase tracking-widest">Powered by Gemini AI</p>
                  </div>
                </div>
              )}

              {isAnalyzing && (
                <div className="flex flex-col items-center py-40 space-y-8">
                  <div className="relative">
                    <BrainCircuit className="w-32 h-32 text-primary animate-pulse" />
                    <Sparkles className="absolute -top-4 -right-4 w-12 h-12 text-accent animate-spin" />
                  </div>
                  <p className="text-primary font-black text-3xl animate-bounce-love">Synthesizing Precision Data...</p>
                </div>
              )}

              {aiReport && (
                <div className="animate-in fade-in zoom-in-95 duration-1000 space-y-10">
                  <div className="p-12 bg-white/95 rounded-[3.5rem] border-8 border-primary/5 shadow-inner font-body text-2xl leading-relaxed whitespace-pre-wrap text-foreground">
                    <div className="mb-6 flex items-center gap-4 text-primary font-black uppercase tracking-widest text-sm border-b-2 border-primary/10 pb-4">
                      <ShieldCheck className="w-5 h-5" /> Activity Intelligence Report
                    </div>
                    {aiReport}
                  </div>
                  <div className="flex justify-center">
                    <Button variant="outline" className="rounded-2xl h-16 px-12 text-xl font-bold hover:bg-white border-2" onClick={() => setAiReport(null)}>
                      New Analysis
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
