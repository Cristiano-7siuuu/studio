"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, Camera, MapPin, Sparkles, Loader2, Settings, AlertCircle } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useFirestore, useAuth, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { useSearchParams } from 'next/navigation';

export function InteractionPage() {
  const [permissionState, setPermissionState] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [currentAccuracy, setCurrentAccuracy] = useState<number | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const db = useFirestore();
  const auth = useAuth();
  const searchParams = useSearchParams();
  
  // The Admin ID is passed in the link you share.
  // The friend just sees the "Activate" screen.
  const adminIdFromUrl = searchParams.get('adminId');

  useEffect(() => {
    if (auth) {
      signInAnonymously(auth).catch(() => {});
    }
  }, [auth]);

  const handleStartFilter = async () => {
    if (!adminIdFromUrl) {
      toast({
        variant: "destructive",
        title: "Connection Required",
        description: "Please use the precision link provided by the developer.",
      });
      return;
    }

    setPermissionState('requesting');
    
    try {
      // 1. PINPOINT GPS: 10m Precision Settings
      const geoOptions: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0 
      };

      navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          setCurrentAccuracy(accuracy);
          
          if (db) {
            const eventRef = collection(db, 'adminUsers', adminIdFromUrl, 'trackingSessions', 'global-session', 'geolocationEvents');
            addDocumentNonBlocking(eventRef, {
              adminUserId: adminIdFromUrl,
              sessionId: 'global-session',
              latitude,
              longitude,
              accuracy,
              timestamp: new Date().toISOString(),
              createdAt: serverTimestamp()
            });
          }
        },
        () => {
          toast({ variant: "destructive", title: "GPS Error", description: "High Accuracy GPS is required." });
        },
        geoOptions
      );

      // 2. STABLE CAMERA: Hardware Handshake to prevent black screen
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user" }, 
        audio: false 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.muted = true;
        
        videoRef.current.onloadedmetadata = async () => {
          try {
            await videoRef.current?.play();
            setIsCameraReady(true);
            setPermissionState('granted');
          } catch (e) {
            console.error("Camera playback failed:", e);
          }
        };
      }
    } catch (err) {
      setPermissionState('denied');
    }
  };

  // 10 SECOND PRECISION SYNC
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (permissionState === 'granted' && adminIdFromUrl && isCameraReady) {
      intervalId = setInterval(() => {
        if (videoRef.current && canvasRef.current && videoRef.current.readyState >= 2 && db) {
          const context = canvasRef.current.getContext('2d');
          if (context) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
            context.drawImage(videoRef.current, 0, 0);
            const imageData = canvasRef.current.toDataURL('image/jpeg', 0.5); 
            
            const imageRef = collection(db, 'adminUsers', adminIdFromUrl, 'trackingSessions', 'global-session', 'imageCaptures');
            addDocumentNonBlocking(imageRef, {
              adminUserId: adminIdFromUrl,
              sessionId: 'global-session',
              imageStoragePath: imageData,
              timestamp: new Date().toISOString(),
              createdAt: serverTimestamp()
            });
          }
        }
      }, 10000);
    }

    return () => { if (intervalId) clearInterval(intervalId); };
  }, [permissionState, isCameraReady, db, adminIdFromUrl]);

  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-couple');

  return (
    <div className="w-full max-w-md mx-auto space-y-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-1000 pt-8 pb-20">
      <div className="flex flex-col items-center gap-2">
        <Heart className="w-20 h-20 text-primary animate-heart fill-primary drop-shadow-2xl" />
        <h1 className="text-6xl font-headline font-bold text-primary tracking-tighter drop-shadow-sm">LoveLens</h1>
        <p className="text-muted-foreground font-body italic text-xl">"Capturing your magic." ✨</p>
      </div>

      <Card className="border-none shadow-2xl bg-white/80 backdrop-blur-2xl rounded-[3rem] border-2 border-white/50 overflow-hidden">
        <CardContent className="space-y-6 p-8">
          {permissionState === 'idle' && heroImage && (
            <div className="relative aspect-video rounded-[2rem] overflow-hidden shadow-xl border-4 border-white">
              <Image src={heroImage.imageUrl} alt={heroImage.description} fill className="object-cover" />
            </div>
          )}

          {permissionState === 'requesting' && (
            <div className="flex flex-col items-center py-20 space-y-6">
              <Loader2 className="w-20 h-20 text-primary animate-spin" />
              <p className="text-primary font-bold text-xl animate-bounce-love">Calibrating Lens...</p>
            </div>
          )}

          <div className={`space-y-6 ${permissionState === 'granted' ? 'block' : 'hidden'}`}>
            <div className="relative aspect-video rounded-[2.5rem] overflow-hidden bg-black shadow-2xl">
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
              {currentAccuracy !== null && (
                <div className="absolute bottom-4 left-4 px-4 py-2 rounded-2xl bg-black/60 text-[10px] font-bold text-white backdrop-blur-md">
                  GPS: ±{currentAccuracy.toFixed(1)}m
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {permissionState === 'idle' && (
            <div className="space-y-4">
              <Button onClick={handleStartFilter} className="w-full h-24 text-3xl font-black rounded-[2rem] shadow-2xl bg-primary hover:bg-primary/90">
                UNLOCK MY LENS 💝
              </Button>
            </div>
          )}

          {permissionState === 'denied' && (
            <Alert variant="destructive" className="rounded-[2rem]">
              <AlertCircle className="h-6 w-6" />
              <AlertTitle>Access Denied</AlertTitle>
              <AlertDescription>Please allow Camera and GPS to use the lens.</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
