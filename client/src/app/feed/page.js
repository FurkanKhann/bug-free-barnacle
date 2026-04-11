'use client';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { MapPin, LogOut, PlusCircle, Navigation, Heart, MessageCircle, Image as ImageIcon, Camera, Trash2, Users, Bell, UserX, UserPlus, Globe, Lock, Search, Eye, Clock } from 'lucide-react';
import dynamic from 'next/dynamic';
import { io } from 'socket.io-client';

const MapComponent = dynamic(() => import('@/components/MapComponent'), { ssr: false });

export default function Feed() {
  const { user, logout, loading, fetchUser } = useAuth();
  const router = useRouter();
  
  const [posts, setPosts] = useState([]);
  const [location, setLocation] = useState(null);
  const [locationName, setLocationName] = useState('Me');
  const [newPostsQueue, setNewPostsQueue] = useState([]);
  
  // Modals state
  const [isPosting, setIsPosting] = useState(false);
  const [commentingPost, setCommentingPost] = useState(null);
  const [activeStory, setActiveStory] = useState(null);
  const [storyCommentText, setStoryCommentText] = useState('');
  const [showProfileConfig, setShowProfileConfig] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null); // specific user menu (block/add)
  const [showRequests, setShowRequests] = useState(false);
  const [showFriendsList, setShowFriendsList] = useState(false);

  // Form states
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [postType, setPostType] = useState('post');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [commentText, setCommentText] = useState('');
  
  // Search states
  const [searchLocationUrl, setSearchLocationUrl] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [showUserSearch, setShowUserSearch] = useState(false);
  
  const fileInputRef = useRef(null);
  const profilePicRef = useRef(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  useEffect(() => {
    const socket = io('http://localhost:5000');
    
    socket.on('new_post', (post) => {
      // Security intercept: do not queue private posts if not a friend/user
      if (post.visibility === 'friends' && post.user._id !== user?._id && !user?.friends?.includes(post.user._id) && !user?.friends?.map(f=>f._id).includes(post.user._id)) {
          return; 
      }
      if (post.user._id === user?._id || post.user === user?._id || post.postType === 'story') {
         setPosts(prev => [post, ...prev]);
      } else {
         setNewPostsQueue(prev => [post, ...prev]);
      }
    });

    socket.on('post_updated', (updatedPost) => {
      setPosts(prev => prev.map(p => p._id === updatedPost._id ? updatedPost : p));
      if (commentingPost?._id === updatedPost._id) setCommentingPost(updatedPost);
    });

    socket.on('post_deleted', (deletedId) => {
      setPosts(prev => prev.filter(p => p._id !== deletedId));
    });

    return () => socket.disconnect();
  }, [user, commentingPost]);

  // Track Views when opening comments or stories
  useEffect(() => {
    if (commentingPost) {
      axios.post(`http://localhost:5000/api/posts/${commentingPost._id}/view`, {}, { headers: apiHeaders() }).catch(()=>{});
    }
  }, [commentingPost]);

  useEffect(() => {
    if (activeStory && !activeStory.views?.includes(user._id)) {
      axios.post(`http://localhost:5000/api/posts/${activeStory._id}/view`, {}, { headers: apiHeaders() }).catch(()=>{});
      setPosts(prev => prev.map(p => {
        if (p._id === activeStory._id) return { ...p, views: [...(p.views || []), user._id] };
        return p;
      }));
    }
  }, [activeStory, user]);

  useEffect(() => {
    if (navigator.geolocation && !location) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) => setLocation({ latitude: 40.7128, longitude: -74.0060 })
      );
    }
  }, []);

  // Reverse Geocoding
  useEffect(() => {
    if (location) {
        axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.latitude}&lon=${location.longitude}&zoom=10`)
             .then(res => setLocationName(res.data.address?.city || res.data.address?.town || res.data.address?.village || res.data.name || 'Me'))
             .catch(() => setLocationName('Me'));
    }
  }, [location]);

  useEffect(() => {
    if (location && user) fetchNearbyPosts();
  }, [location, user]);

  const apiHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  const fetchNearbyPosts = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/posts/nearby?longitude=${location.longitude}&latitude=${location.latitude}`, { headers: apiHeaders() });
      setPosts(res.data);
    } catch (err) {}
  };

  // Search logic
  useEffect(() => {
    if (userSearchQuery.length > 1) {
      const timer = setTimeout(async () => {
         try {
           const res = await axios.get(`http://localhost:5000/api/users/search?q=${userSearchQuery}`, { headers: apiHeaders() });
           setUserSearchResults(res.data);
           setShowUserSearch(true);
         } catch(e){}
      }, 400);
      return () => clearTimeout(timer);
    } else {
      setShowUserSearch(false);
      setUserSearchResults([]);
    }
  }, [userSearchQuery]);

  const handleLocationSearch = async (e) => {
    e.preventDefault();
    if (!searchLocationUrl.trim()) return;
    try {
      const res = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchLocationUrl)}`);
      if (res.data && res.data.length > 0) {
        setLocation({ latitude: parseFloat(res.data[0].lat), longitude: parseFloat(res.data[0].lon) });
        setLocationName(res.data[0].display_name.split(',')[0]);
        setSearchLocationUrl('');
      } else {
        alert("Location not found via Nominatim.");
      }
    } catch(err){}
  };

  // POSTS
  const handleCreatePost = async (e) => {
    e.preventDefault();
    if ((!caption.trim() && !mediaFile) || !location) return;

    try {
      const formData = new FormData();
      formData.append('caption', caption);
      formData.append('longitude', location.longitude);
      formData.append('latitude', location.latitude);
      formData.append('visibility', visibility);
      formData.append('postType', postType);
      if (mediaFile) formData.append('media', mediaFile);

      await axios.post('http://localhost:5000/api/posts', formData, {
        headers: { ...apiHeaders(), 'Content-Type': 'multipart/form-data' }
      });
      setIsPosting(false); setCaption(''); setMediaFile(null); setMediaPreview(null); setPostType('post');
    } catch (err) {}
  };

  const handleDeletePost = async (postId) => {
    if (confirm("Delete this post?")) {
      try {
        await axios.delete(`http://localhost:5000/api/posts/${postId}`, { headers: apiHeaders() });
      } catch (err) {}
    }
  };

  // SOCIAL
  const handleLike = async (postId) => {
    try { await axios.put(`http://localhost:5000/api/posts/${postId}/like`, {}, { headers: apiHeaders() }); } catch(err) {}
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await axios.post(`http://localhost:5000/api/posts/${commentingPost._id}/comment`, { text: commentText }, { headers: apiHeaders() });
      setCommentText('');
    } catch (err) {}
  };

  const handleStoryComment = async (e) => {
    e.preventDefault();
    if (!storyCommentText.trim()) return;
    try {
      await axios.post(`http://localhost:5000/api/posts/${activeStory._id}/comment`, { text: storyCommentText }, { headers: apiHeaders() });
      setStoryCommentText('');
      alert('Interaction registered!');
      setActiveStory(null);
    } catch (err) {}
  };

  const handleSendFriendRequest = async (targetId) => {
    try {
      await axios.post(`http://localhost:5000/api/users/${targetId}/friend-request`, {}, { headers: apiHeaders() });
      alert("Friend request sent!");
      setSelectedUser(null);
    } catch (err) {}
  };

  const handleAcceptRequest = async (targetId) => {
    try {
      await axios.post(`http://localhost:5000/api/users/${targetId}/friend-accept`, {}, { headers: apiHeaders() });
      await fetchUser(); // reload user to get new friend list
      alert("Friend added!");
    } catch (err) {}
  };

  const handleBlockUser = async (targetId) => {
    if (confirm("Are you sure you want to block or unblock this user?")) {
      try {
        await axios.post(`http://localhost:5000/api/users/${targetId}/block`, {}, { headers: apiHeaders() });
        await fetchUser();
        fetchNearbyPosts(); // refresh feed immediately
        setSelectedUser(null);
      } catch (err) {}
    }
  };

  const handleProfilePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const formData = new FormData(); formData.append('media', file);
        await axios.post('http://localhost:5000/api/users/profile-photo', formData, { headers: { ...apiHeaders(), 'Content-Type': 'multipart/form-data'}});
        await fetchUser();
      } catch (err) {}
    }
  };

  if (loading || !user) return null;

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 overflow-hidden font-sans">
      
      {/* Sidebar */}
      <nav className="w-20 md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between py-6 z-20">
        <div className="flex flex-col items-center md:items-start md:px-6">
          <div className="flex items-center gap-3 mb-10">
             <div className="bg-blue-600 text-white p-2 rounded-lg shadow-sm">
                <MapPin className="h-6 w-6" />
             </div>
             <span className="text-xl font-extrabold tracking-tight hidden md:block">Barnacle</span>
          </div>

          <button className="flex items-center gap-4 text-blue-600 dark:text-blue-400 w-full p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 font-semibold mb-2">
            <Navigation className="h-6 w-6" /> <span className="hidden md:block">Nearby Feed</span>
          </button>
          
          <button onClick={() => setShowRequests(!showRequests)} className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-400 w-full p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 mb-1 transition-colors">
            <div className="flex items-center gap-4">
              <Bell className="h-6 w-6" /> <span className="hidden md:block">Requests</span>
            </div>
            {user.friendRequests?.length > 0 && <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{user.friendRequests.length}</span>}
          </button>

          <button onClick={() => setShowFriendsList(!showFriendsList)} className="flex items-center gap-4 text-slate-600 dark:text-slate-400 w-full p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 mb-2 transition-colors">
            <Users className="h-6 w-6" /> <span className="hidden md:block">Friends</span>
          </button>

          <button onClick={() => setIsPosting(true)} className="flex items-center justify-center gap-2 mt-4 bg-blue-600 hover:bg-blue-700 text-white w-12 h-12 md:w-full md:h-12 rounded-full md:rounded-lg shadow-md transition-all">
            <PlusCircle className="h-6 w-6" /> <span className="hidden md:block font-bold">New Post</span>
          </button>
        </div>

        <div className="flex flex-col items-center md:items-start md:px-6 mt-auto">
          <div 
             onClick={() => setShowProfileConfig(true)}
             className="flex items-center gap-3 border border-slate-200 dark:border-slate-700 p-2 md:p-3 rounded-xl w-full mb-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            {user.profilePicture ? (
              <img src={`http://localhost:5000${user.profilePicture}`} className="w-10 h-10 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-10 h-10 bg-gradient-to-tr from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold shrink-0">
                 {user.username?.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="hidden md:block overflow-hidden">
               <p className="font-semibold text-sm truncate">{user.username}</p>
               <p className="text-xs text-slate-500 truncate" onClick={(e) => { e.stopPropagation(); router.push(`/profile/${user._id}`); }}>View Profile</p>
            </div>
          </div>
          <button onClick={logout} className="flex items-center gap-4 text-slate-500 hover:text-red-500 w-full p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <LogOut className="h-6 w-6" /> <span className="hidden md:block font-medium">Log out</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex justify-center relative overflow-y-auto bg-slate-50 dark:bg-slate-950">
        <div className="max-w-xl w-full px-4 py-4 md:py-8 relative z-10">
          
          {/* Stories Strip First! (Insta Style) */}
          {posts.filter(p => p.postType === 'story').length > 0 && (
            <div className="flex gap-4 overflow-x-auto pb-4 mb-2 scrollbar-hide">
              {posts.filter(p => p.postType === 'story').map(story => {
                const isViewed = story.views?.includes(user._id);
                return (
                 <div key={story._id} className="flex flex-col items-center gap-1 cursor-pointer" onClick={() => setActiveStory(story)}>
                   <div className={`w-16 h-16 rounded-full p-0.5 ${isViewed ? 'bg-slate-300 dark:bg-slate-700' : 'bg-gradient-to-tr from-yellow-400 to-fuchsia-600'}`}>
                     <div className="w-full h-full bg-white dark:bg-slate-900 rounded-full p-0.5">
                        {story.user?.profilePicture ? (
                          <img src={`http://localhost:5000${story.user.profilePicture}`} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full flex items-center justify-center font-bold text-lg">{story.user?.username?.charAt(0).toUpperCase()}</div>
                        )}
                     </div>
                   </div>
                   <span className="text-xs font-medium truncate w-16 text-center text-slate-600 dark:text-slate-400">{story.user?.username}</span>
                 </div>
                )
              })}
            </div>
          )}

          <div className="sticky top-0 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md pb-4 pt-2 z-20 flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 mb-6">
            <div className="flex justify-between items-center w-full">
              <h1 className="text-xl font-bold flex items-center gap-2 truncate">Near <span className="text-blue-600 dark:text-blue-400">{locationName}</span> <span className="text-xs font-medium text-slate-500 border border-slate-300 dark:border-slate-700 px-2 py-1 rounded-full shrink-0">10km</span></h1>
              
              {/* User Search Bar */}
              <div className="relative">
                <input 
                  type="text" placeholder="Search Users..." 
                  className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full px-4 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-40 md:w-52"
                  value={userSearchQuery} onChange={(e) => setUserSearchQuery(e.target.value)}
                />
                <Search className="h-4 w-4 absolute right-3 top-2 text-slate-400" />
                
                {showUserSearch && userSearchResults.length > 0 && (
                  <div className="absolute top-10 right-0 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
                     {userSearchResults.map(sUser => (
                       <div 
                         key={sUser._id} 
                         className="flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-100 dark:border-slate-800 last:border-0" 
                         onClick={() => { setSelectedUser(sUser); setShowUserSearch(false); setUserSearchQuery(''); }}>
                          {sUser.profilePicture ? (
                             <img src={`http://localhost:5000${sUser.profilePicture}`} className="w-8 h-8 rounded-full object-cover" />
                          ) : (
                             <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex justify-center items-center font-bold text-xs text-slate-700 dark:text-slate-300">{sUser.username[0].toUpperCase()}</div>
                          )}
                          <span className="font-semibold text-sm">{sUser.username}</span>
                       </div>
                     ))}
                  </div>
                )}
              </div>
            </div>

            {/* Location (Teleport) Search Bar */}
            <form onSubmit={handleLocationSearch} className="relative w-full">
               <input 
                 type="text" placeholder="Teleport map to city or address..." 
                 className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 pr-16" 
                 value={searchLocationUrl} onChange={(e) => setSearchLocationUrl(e.target.value)} 
               />
               <button type="submit" className="absolute right-1.5 top-1.5 bg-slate-800 dark:bg-slate-700 text-white rounded-lg px-4 py-1 text-xs font-bold hover:bg-slate-700 dark:hover:bg-slate-600 transition-colors shadow-sm">Go</button>
            </form>
          </div>

          {newPostsQueue.length > 0 && (
            <div className="flex justify-center mb-4 sticky top-20 z-30">
              <button 
                onClick={() => { setPosts(prev => [...newPostsQueue, ...prev]); setNewPostsQueue([]); }}
                className="bg-blue-600 text-white px-6 py-2 rounded-full shadow-lg font-medium text-sm flex items-center gap-2">
                ↑ {newPostsQueue.length} new nearby
              </button>
            </div>
          )}


          {posts.filter(p => p.postType !== 'story').length === 0 ? (
            <div className="text-center py-20 text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
              <MapPin className="h-10 w-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
              <p className="font-medium">No posts nearby yet.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {posts.filter(p => p.postType !== 'story').map(post => {
                const hasLiked = post.likes.includes(user._id);
                const isAuthor = post.user?._id === user._id;

                return (
                  <div key={post._id} className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm relative group">
                    {/* Header */}
                    <div className="flex justify-between items-start mb-3">
                      <div 
                        className="flex items-center gap-3 cursor-pointer"
                        onClick={() => { if(!isAuthor) setSelectedUser(post.user) }}
                      >
                        {post.user?.profilePicture ? (
                           <img src={`http://localhost:5000${post.user.profilePicture}`} className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                           <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full flex items-center justify-center font-bold">
                             {post.user?.username?.charAt(0).toUpperCase() || 'A'}
                           </div>
                        )}
                        <div>
                          <h3 className="font-bold text-sm tracking-tight flex items-center gap-1">
                             {post.user?.username || 'Anonymous'}
                             {post.visibility === 'friends' && <Lock className="h-3 w-3 text-slate-400" />}
                          </h3>
                          <p className="text-xs text-slate-500">{new Date(post.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} • nearby</p>
                        </div>
                      </div>
                      {isAuthor && (
                        <button onClick={() => handleDeletePost(post._id)} className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    
                    {/* Body */}
                    <p className="text-slate-800 dark:text-slate-200 mb-3 whitespace-pre-wrap leading-relaxed text-sm">{post.caption}</p>
                    
                    {post.mediaUrl && (
                       <div className="mb-4 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                         {post.mediaType === 'video' ? (
                           <video src={`http://localhost:5000${post.mediaUrl}`} controls className="w-full max-h-96 object-contain" />
                         ) : (
                           <img src={`http://localhost:5000${post.mediaUrl}`} alt="Post media" className="w-full max-h-96 object-cover" />
                         )}
                       </div>
                    )}
                    
                    {/* Footer */}
                    <div className="flex items-center gap-6 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                      <button onClick={() => handleLike(post._id)} className={`flex items-center gap-2 font-medium text-sm transition-colors ${hasLiked ? 'text-pink-600 dark:text-pink-500' : 'text-slate-500 hover:text-pink-500'}`}>
                        <Heart className="h-5 w-5" fill={hasLiked ? "currentColor" : "none"} /> <span>{post.likes.length}</span>
                      </button>
                      <button onClick={() => setCommentingPost(post)} className="flex items-center gap-2 text-slate-500 hover:text-blue-500 transition-colors font-medium text-sm">
                        <MessageCircle className="h-5 w-5" /> <span>{post.comments?.length || 0}</span>
                      </button>
                      {isAuthor && (
                        <div className="flex items-center gap-2 text-slate-500 ml-auto font-medium text-sm tooltip" title="Unique views from local area">
                          <Eye className="h-5 w-5" /> <span>{post.views?.length || 0}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Map Panel */}
      <div className="hidden md:block w-1/2 lg:w-[450px] border-l border-slate-200 dark:border-slate-800 relative bg-slate-100 dark:bg-slate-900">
         {location ? <MapComponent posts={posts} center={[location.latitude, location.longitude]} /> : null}
      </div>

      {/* Create Post Modal */}
      {isPosting && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">Create Post</h2>
              
              <div className="flex gap-2">
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
                   <button type="button" onClick={() => setPostType('post')} className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md font-medium ${postType === 'post' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500'}`}>Post</button>
                   <button type="button" onClick={() => setPostType('story')} className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md font-medium ${postType === 'story' ? 'bg-gradient-to-r from-yellow-400 to-fuchsia-600 text-white shadow-sm' : 'text-slate-500'}`}><Clock className="h-3 w-3" /> Story (24h)</button>
                </div>
                
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
                   <button type="button" onClick={() => setVisibility('public')} className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md font-medium ${visibility === 'public' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500'}`}><Globe className="h-3 w-3" /> Public</button>
                   <button type="button" onClick={() => setVisibility('friends')} className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md font-medium ${visibility === 'friends' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500'}`}><Users className="h-3 w-3" /> Friends</button>
                </div>
              </div>
            </div>

            <form onSubmit={handleCreatePost}>
              <textarea 
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 focus:outline-none min-h-[120px] resize-none mb-3 text-sm placeholder:text-slate-400"
                placeholder="What's happening around here?" value={caption} onChange={(e) => setCaption(e.target.value)} autoFocus
              ></textarea>

              {mediaPreview && (
                <div className="mb-4 relative inline-block rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                   {mediaFile?.type.startsWith('video') ? <video src={mediaPreview} className="h-32" /> : <img src={mediaPreview} className="h-32 object-cover" />}
                   <button type="button" onClick={() => {setMediaFile(null); setMediaPreview(null);}} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 text-xs">✕</button>
                </div>
              )}
              
              <div className="flex items-center justify-between mt-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex gap-2">
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2 text-blue-600 bg-blue-50 dark:bg-blue-500/10 rounded-full hover:bg-blue-100"><ImageIcon className="h-5 w-5" /></button>
                  <button type="button" onClick={() => { fileInputRef.current.setAttribute('capture', 'environment'); fileInputRef.current?.click(); }} className="p-2 text-blue-600 bg-blue-50 dark:bg-blue-500/10 rounded-full hover:bg-blue-100"><Camera className="h-5 w-5" /></button>
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={(e) => { const file=e.target.files[0]; if(file){setMediaFile(file);setMediaPreview(URL.createObjectURL(file));} }} />
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsPosting(false); setMediaFile(null); setMediaPreview(null); }} className="px-4 py-2 rounded-lg hover:bg-slate-100 text-sm">Cancel</button>
                  <button type="submit" disabled={!location || (!caption.trim() && !mediaFile)} className="px-6 py-2 rounded-lg bg-blue-600 text-white font-semibold text-sm disabled:opacity-50">Post</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Comments Modal Overlay */}
      {commentingPost && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setCommentingPost(null)}>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg h-[80vh] flex flex-col rounded-2xl shadow-2xl relative" onClick={e=>e.stopPropagation()}>
             <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
               <h3 className="font-bold text-lg">Comments</h3>
               <button onClick={() => setCommentingPost(null)} className="text-slate-400 hover:text-slate-600">✕</button>
             </div>
             
             <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {commentingPost.comments?.length === 0 && <p className="text-center text-slate-400 mt-10">No comments yet.</p>}
                {commentingPost.comments?.map(comment => (
                  <div key={comment._id} className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg text-sm">
                    <span className="font-bold mr-2">{comment.user?.username || 'Anonymous'}</span>
                    <span className="text-slate-700 dark:text-slate-300">{comment.text}</span>
                  </div>
                ))}
             </div>

             <form onSubmit={handleComment} className="p-4 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                <input type="text" className="flex-1 bg-slate-50 dark:bg-slate-950 px-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 border border-slate-200 dark:border-slate-800" placeholder="Add a comment..." value={commentText} onChange={e=>setCommentText(e.target.value)} />
                <button disabled={!commentText.trim()} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium text-sm disabled:opacity-50">Post</button>
             </form>
          </div>
        </div>
      )}

      {/* Story Viewer Overlay (Instagram Style) */}
      {activeStory && (
        <div className="fixed inset-0 bg-black z-[100] flex flex-col" onClick={() => setActiveStory(null)}>
           
           {/* Header / User Info */}
           <div className="absolute top-0 left-0 w-full p-4 bg-gradient-to-b from-black/80 to-transparent flex items-center gap-3 z-10" onClick={e=>e.stopPropagation()}>
              <div className="flex-1 flex items-center gap-3">
                 {activeStory.user?.profilePicture ? (
                   <img src={`http://localhost:5000${activeStory.user.profilePicture}`} className="w-10 h-10 rounded-full object-cover border-2 border-white/20" />
                 ) : (
                   <div className="w-10 h-10 bg-slate-800 text-white rounded-full flex items-center justify-center font-bold border-2 border-white/20">{activeStory.user?.username?.charAt(0).toUpperCase()}</div>
                 )}
                <div>
                  <p className="text-white font-bold text-sm tracking-tight">{activeStory.user?.username}</p>
                  <p className="text-white/60 text-xs">{new Date(activeStory.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} • Near {locationName}</p>
                </div>
              </div>
              <button onClick={() => setActiveStory(null)} className="text-white text-2xl font-bold px-2 py-1 relative z-20">✕</button>
           </div>

           {/* Media Content */}
           <div className="flex-1 flex items-center justify-center relative overflow-hidden">
              {activeStory.mediaUrl ? (
                activeStory.mediaType === 'video' ? (
                  <video src={`http://localhost:5000${activeStory.mediaUrl}`} autoPlay controls className="max-w-full max-h-full object-contain" onClick={e=>e.stopPropagation()}/>
                ) : (
                  <img src={`http://localhost:5000${activeStory.mediaUrl}`} className="max-w-full max-h-full object-contain" onClick={e=>e.stopPropagation()}/>
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 bg-gradient-to-br from-indigo-900 to-purple-800" onClick={e=>e.stopPropagation()}>
                   <p className="text-white text-2xl font-bold text-center leading-relaxed">{activeStory.caption}</p>
                </div>
              )}
              {/* Caption overlay for media context */}
              {activeStory.mediaUrl && activeStory.caption && (
                <div className="absolute top-20 left-4 right-4 bg-black/60 backdrop-blur-md p-4 rounded-xl">
                  <p className="text-white text-sm">{activeStory.caption}</p>
                </div>
              )}
           </div>

           {/* Bottom Interaction Bar */}
           <form onSubmit={handleStoryComment} className="p-4 flex gap-3 pb-8" onClick={e=>e.stopPropagation()}>
              <input 
                type="text" 
                placeholder="Reply to story..."
                className="flex-1 bg-transparent border border-white/30 rounded-full px-5 py-3 text-white placeholder-white/60 focus:outline-none focus:border-white/70"
                value={storyCommentText} onChange={e=>setStoryCommentText(e.target.value)}
              />
              <button disabled={!storyCommentText.trim()} className="text-white font-bold px-4 disabled:opacity-50"><MapPin className="fill-white" /></button>
           </form>
        </div>
      )}

      {/* User Actions Popup */}
      {selectedUser && (
        <div className="fixed inset-0 bg-transparent z-50 flex items-center justify-center" onClick={() => setSelectedUser(null)}>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-2xl flex flex-col gap-2 min-w-[200px]" onClick={e=>e.stopPropagation()}>
             <p className="font-bold text-center border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">@{selectedUser.username}</p>
             <button onClick={() => router.push(`/profile/${selectedUser._id}`)} className="flex items-center gap-2 w-full p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-sm font-medium"><Users className="h-4 w-4"/> View Profile</button>
             <button onClick={() => handleSendFriendRequest(selectedUser._id)} className="flex items-center gap-2 w-full p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg text-sm font-medium"><UserPlus className="h-4 w-4"/> Add Friend</button>
             <button onClick={() => handleBlockUser(selectedUser._id)} className="flex items-center gap-2 w-full p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm font-medium"><UserX className="h-4 w-4"/> Block User</button>
          </div>
        </div>
      )}

      {/* Friend Requests Drawer */}
      {showRequests && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4" onClick={() => setShowRequests(false)}>
           <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl w-full max-w-sm" onClick={e=>e.stopPropagation()}>
             <h3 className="font-bold text-lg mb-4">Friend Requests</h3>
             {user.friendRequests?.length === 0 ? <p className="text-slate-400 text-sm">No pending requests.</p> : null}
             <div className="space-y-3">
               {user.friendRequests?.map(req => (
                 <div key={req._id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="font-semibold text-sm">{req.username}</span>
                    <button onClick={() => handleAcceptRequest(req._id)} className="bg-blue-600 text-white px-3 py-1 text-xs rounded-md font-medium hover:bg-blue-700">Accept</button>
                 </div>
               ))}
             </div>
           </div>
        </div>
      )}

      {/* Friends List Drawer */}
      {showFriendsList && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4" onClick={() => setShowFriendsList(false)}>
           <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl w-full max-w-sm max-h-[80vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
             <h3 className="font-bold text-lg mb-4">Your Friends</h3>
             {user.friends?.length === 0 ? <p className="text-slate-400 text-sm">You haven't added any friends yet.</p> : null}
             <div className="space-y-3">
               {user.friends?.map(friend => (
                 <div key={friend._id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                       {friend.profilePicture ? (
                         <img src={`http://localhost:5000${friend.profilePicture}`} className="w-8 h-8 rounded-full object-cover" />
                       ) : (
                         <div className="w-8 h-8 bg-slate-200 dark:bg-slate-800 rounded-full flex justify-center items-center font-bold text-xs">{friend.username?.charAt(0).toUpperCase()}</div>
                       )}
                       <span className="font-semibold text-sm">{friend.username}</span>
                    </div>
                    <button onClick={() => { setShowFriendsList(false); router.push(`/profile/${friend._id}`); }} className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 px-3 py-1 text-xs rounded-md font-medium transition-colors">View</button>
                 </div>
               ))}
             </div>
           </div>
        </div>
      )}

      {/* Profile Settings (Avatar Setup) */}
      {showProfileConfig && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4" onClick={() => setShowProfileConfig(false)}>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl w-full max-w-sm" onClick={e=>e.stopPropagation()}>
             <h3 className="font-bold text-lg mb-4">Profile Settings</h3>
             <div className="flex flex-col items-center gap-4">
                {user.profilePicture ? (
                  <img src={`http://localhost:5000${user.profilePicture}`} className="w-24 h-24 rounded-full object-cover border-4 border-slate-100 dark:border-slate-800" />
                ) : (
                  <div className="w-24 h-24 bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center text-3xl font-bold">{user.username?.charAt(0).toUpperCase()}</div>
                )}
                <input type="file" className="hidden" ref={profilePicRef} accept="image/*" onChange={handleProfilePhotoUpload} />
                <button onClick={() => profilePicRef.current?.click()} className="bg-slate-100 dark:bg-slate-800 text-sm font-medium px-4 py-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700">Change Photo</button>
             </div>
          </div>
        </div>
      )}

    </div>
  );
}
