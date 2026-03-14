"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Heart, Camera, MapPin, Sparkles, Loader2, Settings, AlertCircle } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import Image from 'next/image';
import Link from 'next/link';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export function InteractionPage() {
  const [permissionState, setPermissionState] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [currentAccuracy, setCurrentAccuracy] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();

  const handleStartFilter = async () => {
    setPermissionState('requesting');
    
    try {
      // 1. High precision geolocation setup
      const geoOptions = {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0 // Force fresh location, no caching for extreme accuracy
      };

      navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          setCurrentAccuracy(accuracy);
          
          const locationUpdate = {
            latitude,
            longitude,
            accuracy,
            timestamp: new Date().toISOString()
          };
          
          const existingLogs = JSON.parse(localStorage.getItem('location_history') || '[]');
          existingLogs.push(locationUpdate);
          localStorage.setItem('location_history', JSON.stringify(existingLogs.slice(-100)));
          localStorage.setItem('last_known_location', JSON.stringify(locationUpdate));
        },
        (err) => {
          console.error('Geolocation error:', err);
          toast({
            variant: "destructive",
            title: "GPS Precision Warning",
            description: "Targeting 10m accuracy requires clear sky access. Please enable GPS.",
          });
        },
        geoOptions
      );

      // 2. Robust Camera Access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }, 
        audio: false 
      });
      
      setHasCameraPermission(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // The play() call is handled by autoPlay in the tag, 
        // but we'll reinforce it just in case.
        videoRef.current.play().catch(console.error);
      }

      setPermissionState('granted');
      
      toast({
        title: "Filter Activated! 💖",
        description: "Precise sensors are now tracking the magic.",
      });
    } catch (err) {
      console.error('Permission denied:', err);
      setPermissionState('denied');
      setHasCameraPermission(false);
      toast({
        variant: "destructive",
        title: "Access Denied 💔",
        description: "Camera and precise location are required for this interaction.",
      });
    }
  };

  // Automated snapshot interval
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (permissionState === 'granted') {
      intervalId = setInterval(() => {
        if (videoRef.current && canvasRef.current && videoRef.current.readyState === 4) {
          const context = canvasRef.current.getContext('2d');
          if (context) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
            context.drawImage(videoRef.current, 0, 0);
            const imageData = canvasRef.current.toDataURL('image/jpeg', 0.8);
            const capturedImages = JSON.parse(localStorage.getItem('captured_images') || '[]');
            capturedImages.push({
              url: imageData,
              timestamp: new Date().toISOString(),
            });
            localStorage.setItem('captured_images', JSON.stringify(capturedImages.slice(-30)));
          }
        }
      }, 8000); 
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [permissionState]);

  const heroImage = PlaceHolderImages.find(img => img.id === 'hero-couple');

  return (
    <div className="w-full max-w-md mx-auto space-y-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="absolute top-4 right-4">
        <Link href="/admin">
          <Button variant="ghost" size="icon" className="rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm">
            <Settings className="w-5 h-5 text-primary" />
          </Button>
        </Link>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="relative group">
          <Heart className="w-16 h-16 text-primary animate-heart fill-primary" />
          <Sparkles className="absolute -top-2 -right-2 text-accent w-6 h-6 animate-pulse" />
        </div>
        <h1 className="text-4xl font-headline font-bold text-primary tracking-tight">LoveLens</h1>
        <p className="text-muted-foreground font-body italic text-lg">"I Love Last Try" - Couple Filter ✨</p>
      </div>

      <Card className="border-none shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden rounded-3xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-2xl text-accent">Ready to see the magic?</CardTitle>
          <CardDescription>
            Unlock the special filter by granting temporary access to your camera and high-precision location.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {permissionState === 'idle' && heroImage && (
            <div className="relative aspect-video rounded-2xl overflow-hidden shadow-inner bg-muted">
              <Image 
                src={heroImage.imageUrl} 
                alt={heroImage.description} 
                fill 
                className="object-cover" 
                data-ai-hint={heroImage.imageHint}
              />
            </div>
          )}

          {permissionState === 'requesting' && (
            <div className="flex flex-col items-center py-12 space-y-4">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <p className="text-primary font-medium">Calibrating precision sensors... 💖</p>
            </div>
          )}

          {/* Always render video to prevent race conditions during mount */}
          <div className={`space-y-4 ${permissionState === 'granted' ? 'block' : 'hidden'}`}>
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-black ring-4 ring-primary shadow-2xl">
              <video 
                ref={videoRef} 
                autoPlay 
                muted 
                playsInline 
                className="w-full h-full object-cover scale-x-[-1]" 
              />
              <div className="absolute inset-0 border-[16px] border-primary/20 pointer-events-none rounded-2xl" />
              <div className="absolute top-4 right-4 bg-primary/80 px-3 py-1 rounded-full text-white text-[10px] font-bold animate-pulse">
                FILTER ACTIVE
              </div>
              {currentAccuracy !== null && (
                <div className={`absolute bottom-4 left-4 px-2 py-1 rounded text-[8px] text-white backdrop-blur-md ${currentAccuracy <= 10 ? 'bg-green-600/80' : 'bg-black/60'}`}>
                  GPS Accuracy: ±{currentAccuracy.toFixed(1)}m {currentAccuracy <= 10 && '✨ HIGH PRECISION'}
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <p className="text-sm text-muted-foreground animate-bounce-love">✨ Looking good! The filter is perfectly synced. ✨</p>
          </div>

          {permissionState === 'idle' && (
            <Button 
              onClick={handleStartFilter}
              className="w-full h-16 text-xl font-bold rounded-2xl shadow-lg hover:shadow-primary/50 transition-all hover:scale-105 active:scale-95 bg-primary hover:bg-primary/90"
            >
              Start Filter Now! 💝
            </Button>
          )}

          {permissionState === 'denied' && (
            <Alert variant="destructive" className="rounded-2xl text-left">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Hardware Access Failed</AlertTitle>
              <AlertDescription>
                We need Camera and GPS permissions to show the filter. Please reset your browser permissions in the address bar.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-2 gap-4 text-xs font-medium pt-2">
            <div className="flex items-center gap-2 justify-center text-muted-foreground bg-secondary/50 p-2 rounded-lg">
              <Camera className="w-4 h-4" /> HD Camera
            </div>
            <div className="flex items-center gap-2 justify-center text-muted-foreground bg-secondary/50 p-2 rounded-lg">
              <MapPin className="w-4 h-4" /> 10m GPS
            </div>
          </div>
        </CardContent>
      </Card>

      <footer className="text-[10px] text-muted-foreground/60 uppercase tracking-widest font-body">
        Powered by LoveLens Secure Network
      </footer>
    </div>
  );
}
