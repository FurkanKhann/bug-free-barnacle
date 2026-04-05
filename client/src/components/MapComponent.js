'use client';
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet's default icon missing issue in Next.js
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Component to dynamically set map center
function MapViewUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function MapComponent({ posts, center }) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return <div className="w-full h-full bg-slate-900 animate-pulse"></div>;

  return (
    <div style={{ height: '100%', width: '100%', minHeight: '100vh' }} className="relative z-0">
      <MapContainer 
        center={center} 
        zoom={13} 
        scrollWheelZoom={true} 
        style={{ height: '100%', width: '100%', position: 'absolute', top: 0, left: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles" // Added class for CSS filtering to match dark theme if desired
        />
        <MapViewUpdater center={center} />

        <Marker position={center}>
          <Popup>You are here</Popup>
        </Marker>

        {posts.map(post => {
          const isPrivate = post.visibility === 'friends';
          const markerHtml = `
            <div style="background: ${isPrivate ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #3b82f6, #6366f1)'}; 
                 width: 32px; height: 32px; 
                 border-radius: 50% 50% 50% 0; 
                 transform: rotate(-45deg); 
                 display: flex; align-items: center; justify-center; 
                 box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -1px rgba(0, 0, 0, 0.2); 
                 border: 2px solid white;
                 position: relative;">
               <div style="transform: rotate(45deg); width: 100%; text-align: center; line-height: 28px; color: white; font-size: 14px;">
                 ${isPrivate ? '🔒' : '📍'}
               </div>
            </div>
          `;
          
          const customIcon = L.divIcon({
            html: markerHtml,
            className: 'custom-map-marker',
            iconSize: [32, 32],
            iconAnchor: [16, 32],
            popupAnchor: [0, -32]
          });

          return (
            <Marker 
              key={post._id} 
              position={[post.location.coordinates[1], post.location.coordinates[0]]}
              icon={customIcon}
            >
              <Popup className="custom-popup">
                <div className="text-sm font-sans p-1">
                   <div className="font-bold border-b border-gray-200 pb-1 mb-1 text-slate-800">
                     {post.user?.username || 'Anonymous'}
                   </div>
                   <p className="mt-1 max-w-[180px] break-words text-slate-600 line-clamp-2">{post.caption}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      <style jsx global>{`
        /* Dark mode filter for OpenStreetMap */
        .leaflet-container {
          background: #0f172a;
        }
        .map-tiles {
          filter: brightness(0.6) invert(1) contrast(3) hue-rotate(200deg) saturate(0.3) brightness(0.7);
        }
      `}</style>
    </div>
  );
}
