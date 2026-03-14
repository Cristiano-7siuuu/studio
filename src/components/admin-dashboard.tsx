"use client";

import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, MapPin, BrainCircuit, RefreshCw, Calendar, Trash2, Home, Loader2, ExternalLink, Copy, Check, Lock } from 'lucide-react';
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

  // Firestore queries - dynamically scoped to the logged-in user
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
        toast({ title: "Secure Dashboard Created", description: "Your private tracking link is ready." });
      });
    }
  };

  const handleDeleteImage = (id: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'adminUsers', user.uid, 'trackingSessions', 'global-session', 'imageCaptures', id);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Deleted", description: "Image capture removed." });
  };

  const handleDeleteLocation = (id: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'adminUsers', user.uid, 'trackingSessions', 'global-session', 'geolocationEvents', id);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Deleted", description: "Location log removed." });
  };

  const handleCopyLink = () => {
    if (!user) return;
    const shareUrl = `${window.location.origin}/?adminId=${user.uid}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({ title: "Link Copied!", description: "Send this link to your friend to start tracking." });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGenerateReport = async () => {
    if (!locations || locations.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "Need location data to generate a report." });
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
      toast({ variant: "destructive", title: "Error", description: "Failed to generate AI report." });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full rounded-[2.5rem] border-none shadow-2xl p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-headline font-bold text-primary">Admin Access</h2>
            <p className="text-muted-foreground">Unlock your private dashboard to generate your tracking link.</p>
          </div>
          <Button onClick={handleInitialize} className="w-full h-16 text-xl rounded-2xl font-bold shadow-lg">
            Initialize Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto py-12 px-4 space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/60 backdrop-blur-lg p-8 rounded-[2rem] border-2 border-white/50 shadow-xl">
        <div className="space-y-1">
          <h1 className="text-4xl font-headline font-bold text-primary flex items-center gap-3">
            Admin Central <Badge className="bg-accent text-white rounded-full px-3 py-1">LIVE</Badge>
          </h1>
          <p className="text-muted-foreground font-body text-lg">Monitoring precision signals from your custom lenses.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button 
            onClick={handleCopyLink} 
            variant="default" 
            className="rounded-2xl h-12 px-6 bg-primary hover:bg-primary/90 text-white font-bold shadow-md"
          >
            {copied ? <Check className="w-5 h-5 mr-2" /> : <Copy className="w-5 h-5 mr-2" />}
            Copy Friend's Tracking Link
          </Button>
          <Link href="/">
            <Button variant="outline" className="rounded-2xl h-12 px-6 hover:bg-white/50">
              <Home className="w-5 h-5 mr-2" /> Home
            </Button>
          </Link>
          <Button variant="outline" className="rounded-2xl h-12 px-6 hover:bg-white/50" onClick={() => window.location.reload()}>
            <RefreshCw className="w-5 h-5 mr-2" /> Sync
          </Button>
        </div>
      </header>

      <Tabs defaultValue="gallery" className="space-y-8">
        <TabsList className="bg-white/40 border-2 border-white/50 h-16 p-2 rounded-3xl w-full md:w-auto shadow-sm backdrop-blur-md">
          <TabsTrigger value="gallery" className="rounded-2xl px-10 h-full text-lg data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg transition-all">
            <Camera className="w-5 h-5 mr-3" /> Gallery
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-2xl px-10 h-full text-lg data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg transition-all">
            <MapPin className="w-5 h-5 mr-3" /> GPS Logs
          </TabsTrigger>
          <TabsTrigger value="ai" className="rounded-2xl px-10 h-full text-lg data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg transition-all">
            <BrainCircuit className="w-5 h-5 mr-3" /> AI Analysis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gallery" className="animate-in fade-in slide-in-from-bottom-2">
          <Card className="border-none shadow-2xl bg-white/70 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
            <CardHeader className="p-8">
              <CardTitle className="text-3xl text-accent font-headline flex items-center gap-3">
                Your Captures ({images?.length || 0})
              </CardTitle>
              <CardDescription className="text-lg">Photos sent from anyone using your personalized tracking link.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              {imagesLoading ? (
                <div className="flex justify-center py-24"><Loader2 className="w-12 h-12 text-primary animate-spin" /></div>
              ) : !images || images.length === 0 ? (
                <div className="py-24 text-center text-muted-foreground border-4 border-dashed rounded-[3rem] bg-white/50">
                  <Camera className="w-20 h-20 mx-auto mb-6 opacity-10" />
                  <p className="text-xl font-medium">No photos yet. Send your link to a friend!</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {images.map((img) => (
                    <div key={img.id} className="group relative aspect-[3/4] rounded-3xl overflow-hidden bg-muted border-2 border-white shadow-md hover:shadow-2xl hover:scale-[1.05] transition-all duration-300">
                      <img src={img.imageStoragePath} className="w-full h-full object-cover" alt="Capture" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                        <span className="text-[10px] text-white/90 font-mono mb-2">
                          {new Date(img.timestamp).toLocaleString()}
                        </span>
                        <Button 
                          variant="destructive" 
                          size="sm" 
                          className="w-full rounded-xl h-10"
                          onClick={() => handleDeleteImage(img.id)}
                        >
                          <Trash2 className="w-4 h-4 mr-2" /> Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="animate-in fade-in slide-in-from-bottom-2">
          <Card className="border-none shadow-2xl bg-white/70 backdrop-blur-xl rounded-[2.5rem]">
            <CardHeader className="p-8">
              <CardTitle className="text-3xl text-accent font-headline">GPS Path Tracking</CardTitle>
              <CardDescription className="text-lg">Real-time location signals from your friends.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <ScrollArea className="h-[600px] w-full pr-6">
                <div className="space-y-4">
                  {locationsLoading ? (
                    <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
                  ) : !locations || locations.length === 0 ? (
                    <p className="text-center py-20 text-muted-foreground italic text-lg">Waiting for signals... 🛰️</p>
                  ) : (
                    locations.map((log) => (
                      <div key={log.id} className="group flex flex-col md:flex-row md:items-center justify-between p-6 bg-white/60 rounded-3xl border-2 border-white shadow-sm hover:border-primary/30 transition-all">
                        <div className="flex items-center gap-5">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transform group-hover:rotate-12 transition-transform ${log.accuracy <= 10 ? 'bg-green-500 text-white' : 'bg-primary text-white'}`}>
                            <MapPin className="w-7 h-7" />
                          </div>
                          <div>
                            <p className="text-xl font-bold font-headline text-foreground">Lat: {log.latitude.toFixed(6)}, Lng: {log.longitude.toFixed(6)}</p>
                            <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                              <Calendar className="w-4 h-4" /> {new Date(log.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-3 mt-4 md:mt-0">
                          <div className="flex items-center gap-2">
                            <Badge variant={log.accuracy <= 15 ? "default" : "outline"} className={`px-4 py-1.5 rounded-full text-sm font-bold ${log.accuracy <= 10 ? "bg-green-600 text-white" : ""}`}>
                                Accuracy: ±{log.accuracy.toFixed(1)}m
                            </Badge>
                            <Link href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`} target="_blank">
                              <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/10 rounded-full">
                                <ExternalLink className="w-5 h-5" />
                              </Button>
                            </Link>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                                onClick={() => handleDeleteLocation(log.id)}
                            >
                                <Trash2 className="w-5 h-5" />
                            </Button>
                          </div>
                          {log.accuracy <= 10 && <span className="text-[10px] text-green-600 font-bold uppercase tracking-widest animate-pulse">✨ Pinpoint Accuracy Confirmed</span>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="animate-in fade-in slide-in-from-bottom-2">
          <Card className="border-none shadow-2xl bg-white/70 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
            <CardHeader className="bg-primary/5 p-8 border-b-2 border-white">
              <CardTitle className="text-3xl text-primary font-headline flex items-center gap-3">
                <BrainCircuit className="w-10 h-10" /> Activity Intelligence
              </CardTitle>
              <CardDescription className="text-lg">AI analyzes GPS clusters to identify home, work, and routines.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              {!aiReport && !isAnalyzing && (
                <div className="text-center py-20 space-y-6">
                  <Button 
                      onClick={handleGenerateReport} 
                      className="h-20 px-12 text-2xl font-bold rounded-[1.8rem] bg-primary text-white hover:bg-primary/90 shadow-xl transition-all hover:scale-[1.02]"
                      disabled={!locations || locations.length === 0}
                  >
                      Analyze Patterns 🔮
                  </Button>
                  <p className="text-lg text-muted-foreground font-body max-w-lg mx-auto">AI identifies significant locations from gathered GPS pathways.</p>
                </div>
              )}

              {isAnalyzing && (
                <div className="flex flex-col items-center py-32 space-y-6">
                  <BrainCircuit className="w-24 h-24 text-primary animate-pulse" />
                  <p className="text-primary font-bold text-2xl animate-bounce-love">AI is synthesizing precision data...</p>
                </div>
              )}

              {aiReport && (
                <div className="animate-in fade-in zoom-in-95 duration-700 space-y-8">
                  <div className="p-10 bg-white/90 rounded-[3rem] border-4 border-primary/10 shadow-inner font-body text-xl leading-relaxed whitespace-pre-wrap text-foreground">
                    {aiReport}
                  </div>
                  <div className="flex justify-center">
                    <Button variant="outline" className="rounded-2xl h-14 px-10 text-lg hover:bg-white" onClick={() => setAiReport(null)}>
                      Start New Analysis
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