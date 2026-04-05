'use client';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MapPin, ArrowRight } from 'lucide-react';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  if (loading) return (
    <div className="flex h-screen w-full items-center justify-center">
      <div className="animate-pulse flex flex-col items-center">
        <MapPin className="h-12 w-12 text-blue-500 mb-4 animate-bounce" />
        <p className="text-gray-400">Locating coordinates...</p>
      </div>
    </div>
  );

  useEffect(() => {
    if (user) {
      router.push('/feed');
    }
  }, [user, router]);

  if (user) return null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 font-sans">
      <div className="z-10 text-center max-w-lg flex flex-col items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 rounded-2xl shadow-xl">
        <div className="bg-blue-600 p-4 rounded-xl mb-6 shadow-sm">
          <MapPin className="text-white h-10 w-10" />
        </div>
        
        <h1 className="text-4xl font-black tracking-tight mb-4 text-slate-900 dark:text-white">
          Bug-Free Barnacle
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
          The hyper-local social network. Discover what&apos;s happening around you right now, connect with locals, and leave your mark on the map.
        </p>

        <div className="w-full">
          <Link href="/login" className="w-full">
            <button className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-8 py-4 text-white font-semibold transition-colors hover:bg-blue-700 shadow-sm">
               Join the Network <ArrowRight className="h-5 w-5" />
            </button>
          </Link>
        </div>
      </div>
    </main>
  );
}
