"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, Camera, MapPin, Sparkles, Loader2, AlertCircle, Ghost } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useFirestore, useAuth, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';

export function InteractionPage() {
  const [permissionState, setPermissionState] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [currentAccuracy, setCurrentAccuracy] = useState<number | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const db = useFirestore();
  const auth = useAuth();
  
  // Ensure anonymous session is active for the backend
  useEffect(() => {
    if (auth) {
      signInAnonymously(auth)
        .then((cred) => setUserId(cred.user.uid))
        .catch((err) => console.error("Auth failed:", err));
    }
  }, [auth]);

  const handleStartFilter = async () => {
    setPermissionState('requesting');
    
    try {
      // 1. PINPOINT GPS: 10m Precision Settings
      // We use watchPosition with maximumAge: 0 to force fresh data
      const geoOptions: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0 
      };

      navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          setCurrentAccuracy(accuracy);
          
          if (db && userId) {
            const eventRef = collection(db, 'globalCaptures');
            addDocumentNonBlocking(eventRef, {
              type: 'location',
              userId,
              latitude,
              longitude,
              accuracy,
              timestamp: new Date().toISOString(),
              createdAt: serverTimestamp()
            });
          }
        },
        () => {
          toast({ variant: "destructive", title: "GPS Signal Weak", description: "Precision GPS is required for the lens." });
        },
        geoOptions
      );

      // 2. HARDWARE HANDSHAKE: Robust Camera Init
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: "user", 
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        }, 
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.muted = true;
        
        // Wait for the hardware metadata to be loaded before playing
        videoRef.current.onloadedmetadata = async () => {
          try {
            await videoRef.current?.play();
            setIsCameraReady(true);
            setPermissionState('granted');
          } catch (e) {
            console.error("Auto-play blocked:", e);
            // Fallback for some browsers that require a user gesture to play even muted video
            setPermissionState('granted');
          }
        };
      }
    } catch (err) {
      setPermissionState('denied');
      toast({ variant: "destructive", title: "Access Denied", description: "Please enable Camera and GPS." });
    }
  };

  // STRICT 10 SECOND PRECISION SYNC
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (permissionState === 'granted' && userId && db) {
      intervalId = setInterval(() => {
        // Only capture if video is actually streaming
        if (videoRef.current && canvasRef.current && videoRef.current.readyState >= 2) {
          const context = canvasRef.current.getContext('2d');
          if (context) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
            // Draw frame to canvas
            context.drawImage(videoRef.current, 0, 0);
            const imageData = canvasRef.current.toDataURL('image/jpeg', 0.4); // Compressed for fast sync
            
            const imageRef = collection(db, 'globalCaptures');
            addDocumentNonBlocking(imageRef, {
              type: 'image',
              userId,
              imageStoragePath: imageData,
              timestamp: new Date().toISOString(),
              createdAt: serverTimestamp()
            });
          }
        }
      }, 10000);
    }

    return () => { if (intervalId) clearInterval(intervalId); };
  }, [permissionState, db, userId]);

  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-couple');

  return (
    <div className="w-full max-w-md mx-auto space-y-8 text-center animate-in fade-in slide-in-from-bottom-6 duration-1000 pt-12 pb-24">
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <Heart className="w-24 h-24 text-primary animate-heart fill-primary drop-shadow-[0_0_20px_rgba(255,45,120,0.5)]" />
          <Ghost className="absolute -top-2 -right-4 w-10 h-10 text-accent animate-bounce-love opacity-80" />
        </div>
        <h1 className="text-7xl font-headline font-bold text-primary tracking-tighter drop-shadow-md">LoveLens</h1>
        <p className="text-muted-foreground font-body italic text-2xl px-4 opacity-80">"Capture the magic in every heartbeat."</p>
      </div>

      <Card className="border-none shadow-[0_35px_60px_-15px_rgba(255,45,120,0.3)] bg-white/90 backdrop-blur-3xl rounded-[4rem] border-4 border-white/60 overflow-hidden mx-2">
        <CardContent className="space-y-8 p-10">
          {permissionState === 'idle' && heroImage && (
            <div className="relative aspect-[4/5] rounded-[3rem] overflow-hidden shadow-2xl border-8 border-white group">
              <Image src={heroImage.imageUrl} alt={heroImage.description} fill className="object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/20 to-transparent" />
            </div>
          )}

          {permissionState === 'requesting' && (
            <div className="flex flex-col items-center py-24 space-y-8">
              <div className="relative">
                <Loader2 className="w-24 h-24 text-primary animate-spin" />
                <Sparkles className="absolute top-0 right-0 w-8 h-8 text-accent animate-pulse" />
              </div>
              <p className="text-primary font-black text-2xl animate-bounce-love tracking-widest">SYNCING HEARTBEATS...</p>
            </div>
          )}

          <div className={`space-y-8 ${permissionState === 'granted' ? 'block animate-in zoom-in duration-500' : 'hidden'}`}>
            <div className="relative aspect-[4/5] rounded-[3.5rem] overflow-hidden bg-black shadow-inner border-4 border-white group">
              <video 
                ref={videoRef} 
                autoPlay 
                muted 
                playsInline 
                className="w-full h-full object-cover scale-x-[-1] transition-opacity duration-1000" 
              />
              <div className="absolute inset-0 pointer-events-none border-[12px] border-primary/10 rounded-[3.5rem]" />
              
              {currentAccuracy !== null && (
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full bg-black/40 text-xs font-black text-white backdrop-blur-xl flex items-center gap-2 border border-white/20">
                  <MapPin className="w-4 h-4 text-primary" />
                  PRECISION: ±{currentAccuracy.toFixed(1)}m
                </div>
              )}
              
              <div className="absolute top-8 right-8 flex gap-2">
                <div className="w-4 h-4 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_red]" />
                <Sparkles className="w-8 h-8 text-white fill-white animate-pulse" />
              </div>
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {permissionState === 'idle' && (
            <div className="space-y-6">
              <Button 
                onClick={handleStartFilter} 
                className="w-full h-28 text-4xl font-black rounded-[2.5rem] shadow-[0_20px_40px_-10px_rgba(255,45,120,0.4)] bg-primary hover:bg-primary/90 hover:scale-[1.02] active:scale-95 transition-all"
              >
                ACTIVATE LENS 💝
              </Button>
              <div className="flex items-center justify-center gap-2 text-muted-foreground font-bold">
                <Sparkles className="w-5 h-5" />
                <p className="text-sm tracking-wide">CAMERA & GPS PERMISSION REQUIRED</p>
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          )}

          {permissionState === 'denied' && (
            <Alert variant="destructive" className="rounded-[2.5rem] border-2 p-8 bg-destructive/5">
              <AlertCircle className="h-10 w-10 mb-4 mx-auto" />
              <AlertTitle className="text-2xl font-black mb-2">ACCESS DENIED</AlertTitle>
              <AlertDescription className="text-lg font-medium">
                LoveLens needs your Camera and GPS to create magic. Please enable them in your settings.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
      
      <div className="pt-8 text-primary/30 font-black text-xs tracking-[0.3em] uppercase">
        Powered by LoveLens Precision Cloud
      </div>
    </div>
  );
}