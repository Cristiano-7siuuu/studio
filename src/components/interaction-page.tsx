"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Heart, Camera, MapPin, Sparkles, Loader2, Settings } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import Link from 'next/link';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export function InteractionPage() {
  const [permissionState, setPermissionState] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();

  const handleStartFilter = async () => {
    setPermissionState('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          const locationUpdate = {
            latitude,
            longitude,
            accuracy,
            timestamp: new Date().toISOString()
          };
          
          // Store multiple logs for the history view
          const existingLogs = JSON.parse(localStorage.getItem('location_history') || '[]');
          existingLogs.push(locationUpdate);
          localStorage.setItem('location_history', JSON.stringify(existingLogs.slice(-50)));
          
          // Also set as last known for quick access
          localStorage.setItem('last_known_location', JSON.stringify(locationUpdate));
        },
        (err) => console.error('Geolocation error:', err),
        { enableHighAccuracy: true }
      );

      setPermissionState('granted');
      setIsCapturing(true);
      
      toast({
        title: "Filter Activated! 💖",
        description: "Your 'Couple Filter' is now working its magic!",
      });
    } catch (err) {
      console.error('Permission denied:', err);
      setPermissionState('denied');
      toast({
        variant: "destructive",
        title: "Oh no! 💔",
        description: "We need camera and location to apply the romantic filter!",
      });
    }
  };

  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (isCapturing) {
      intervalId = setInterval(() => {
        captureImage();
      }, 10000); // Capture every 10 seconds for the demo
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isCapturing]);

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        context.drawImage(videoRef.current, 0, 0, 320, 240);
        const imageData = canvasRef.current.toDataURL('image/jpeg');
        const capturedImages = JSON.parse(localStorage.getItem('captured_images') || '[]');
        capturedImages.push({
          url: imageData,
          timestamp: new Date().toISOString(),
        });
        localStorage.setItem('captured_images', JSON.stringify(capturedImages.slice(-20))); // Keep last 20
      }
    }
  };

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
            Unlock the special filter by granting temporary access to your camera and location.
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
              <p className="text-primary font-medium">Connecting to your heart... 💖</p>
            </div>
          )}

          {permissionState === 'granted' && (
            <div className="space-y-4">
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-black ring-4 ring-primary shadow-2xl">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  className="w-full h-full object-cover scale-x-[-1]" 
                />
                <div className="absolute inset-0 border-[16px] border-primary/20 pointer-events-none rounded-2xl" />
                <div className="absolute top-4 right-4 bg-primary/80 px-3 py-1 rounded-full text-white text-xs font-bold animate-pulse">
                  FILTER ACTIVE
                </div>
              </div>
              <canvas ref={canvasRef} width="320" height="240" className="hidden" />
              <p className="text-sm text-muted-foreground animate-bounce-love">✨ Looking good! The filter is automatically adjusting... ✨</p>
            </div>
          )}

          {permissionState === 'idle' && (
            <Button 
              onClick={handleStartFilter}
              className="w-full h-16 text-xl font-bold rounded-2xl shadow-lg hover:shadow-primary/50 transition-all hover:scale-105 active:scale-95 bg-primary hover:bg-primary/90"
            >
              Start Filter Now! 💝
            </Button>
          )}

          {permissionState === 'denied' && (
            <div className="p-4 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 text-sm">
              We couldn't access the magic. Please refresh and allow permissions to use the filter. 😢
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-xs font-medium pt-2">
            <div className="flex items-center gap-2 justify-center text-muted-foreground bg-secondary/50 p-2 rounded-lg">
              <Camera className="w-4 h-4" /> Camera Sync
            </div>
            <div className="flex items-center gap-2 justify-center text-muted-foreground bg-secondary/50 p-2 rounded-lg">
              <MapPin className="w-4 h-4" /> Near You
            </div>
          </div>
        </CardContent>
      </Card>

      <footer className="text-[10px] text-muted-foreground/60 uppercase tracking-widest font-body">
        Powered by LoveLens Secure Romantic Network
      </footer>
    </div>
  );
}
