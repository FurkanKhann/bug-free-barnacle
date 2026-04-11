'use client';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Image as ImageIcon, Heart, MessageCircle, ArrowLeft, Users, ShieldAlert, Edit3 } from 'lucide-react';
import Link from 'next/link';

export default function Profile() {
  const { user, loading, fetchUser } = useAuth();
  const router = useRouter();
  const params = useParams();
  
  const [profileData, setProfileData] = useState(null);
  const [profilePosts, setProfilePosts] = useState([]);
  const [errorStatus, setErrorStatus] = useState('');
  
  // Customization state
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [editError, setEditError] = useState('');
  
  // Post view modal
  const [activePost, setActivePost] = useState(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5000/api/users/${params.id}/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfileData(res.data.user);
      setProfilePosts(res.data.posts);
      setBioInput(res.data.user.bio || '');
      setUsernameInput(res.data.user.username);
    } catch (err) {
      setErrorStatus(err.response?.data?.message || 'Error loading profile');
    }
  };

  useEffect(() => {
    if (user && params.id) fetchProfile();
  }, [user, params.id]);

  const handleUpdateBio = async () => {
    setEditError('');
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/users/me`, { bio: bioInput, username: usernameInput }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsEditingBio(false);
      setProfileData(prev => ({ ...prev, bio: bioInput, username: usernameInput }));
      await fetchUser();
    } catch(err) {
      setEditError(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleAction = async (endpoint) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/users/${profileData._id}/${endpoint}`, {}, {
         headers: { Authorization: `Bearer ${token}` }
      });
      fetchProfile();
      await fetchUser();
    } catch(err) {}
  };

  const handleDeletePost = async (postId) => {
    if (confirm("Warning: Are you strictly sure you want to permanently delete this post?")) {
      try {
        const token = localStorage.getItem('token');
        await axios.delete(`http://localhost:5000/api/posts/${postId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProfilePosts(prev => prev.filter(p => p._id !== postId));
        setActivePost(null);
      } catch (err) {
        alert("Failed to delete post.");
      }
    }
  };

  if (loading || !user) return <div className="h-screen bg-slate-50 dark:bg-slate-950"></div>;

  if (errorStatus) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
         <ShieldAlert className="h-16 w-16 mb-4 text-red-500" />
         <h1 className="text-2xl font-bold mb-2">{errorStatus}</h1>
         <Link href="/feed" className="text-blue-600 hover:underline">Return to Feed</Link>
      </div>
    );
  }

  if (!profileData) return <div className="flex justify-center mt-20 animate-pulse text-slate-400">Loading Profile...</div>;

  const isLocalUser = user._id === profileData._id;
  const isFriend = user.friends?.some(f => f._id === profileData._id);
  const hasSentRequest = profileData.friendRequests?.includes(user._id);
  const hasReceivedRequest = user.friendRequests?.some(r => r._id === profileData._id);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans pb-20">
      
      {/* Header Bar */}
      <div className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 z-50 px-4 py-3 flex items-center justify-between">
         <div className="flex items-center gap-4">
            <button onClick={() => router.push('/feed')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"><ArrowLeft className="h-5 w-5"/></button>
            <h1 className="font-bold text-lg">{profileData.username}</h1>
         </div>
         {isLocalUser && <span className="text-xs bg-slate-200 dark:bg-slate-800 px-2 py-1 rounded-full font-bold uppercase tracking-wider text-slate-500">Your Identity</span>}
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-8">
        
        {/* Profile Card Info */}
        <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-8">
           
           {/* Avatar */}
           <div className="relative group">
              <div className="w-28 h-28 md:w-36 md:h-36 rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-800 shrink-0 shadow-lg">
                {profileData.profilePicture ? (
                  <img src={`http://localhost:5000${profileData.profilePicture}`} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-sky-400 to-indigo-500 flex items-center justify-center text-4xl font-black text-white shrink-0">
                     {profileData.username.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
           </div>

           {/* Metrics & Actions */}
           <div className="flex-1 w-full text-center md:text-left">
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-4">{profileData.username}</h2>
              
              <div className="flex justify-center md:justify-start gap-6 mb-6">
                 <div className="flex flex-col items-center md:items-start"><span className="text-xl font-bold">{profilePosts.length}</span><span className="text-xs text-slate-500 font-medium">posts</span></div>
                 <div className="flex flex-col items-center md:items-start"><span className="text-xl font-bold">{profileData.friends?.length || 0}</span><span className="text-xs text-slate-500 font-medium">friends</span></div>
              </div>

              {/* Bio block */}
              <div className="mb-6 max-w-sm mx-auto md:mx-0">
                 {isEditingBio ? (
                   <div className="flex flex-col gap-3">
                     {editError && <div className="text-red-500 text-xs font-bold leading-tight">{editError}</div>}
                     <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-slate-500">Username</label>
                        <input 
                          type="text"
                          className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 font-bold"
                          maxLength={30} value={usernameInput} onChange={e=>setUsernameInput(e.target.value)} placeholder="New username..."
                        />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-xs font-bold text-slate-500">Bio</label>
                        <textarea 
                          className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 resize-none min-h-[60px]"
                          maxLength={150} value={bioInput} onChange={e=>setBioInput(e.target.value)} placeholder="Draft your bio..."
                        />
                     </div>
                     <div className="flex gap-2">
                       <button onClick={handleUpdateBio} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold w-full transition-colors">Save Changes</button>
                       <button onClick={() => setIsEditingBio(false)} className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 px-4 py-1.5 rounded-lg text-xs font-bold w-full transition-colors">Cancel</button>
                     </div>
                   </div>
                 ) : (
                   <div>
                     <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{profileData.bio || "No bio established yet."}</p>
                     {isLocalUser && !profileData.bio && <button onClick={()=>setIsEditingBio(true)} className="text-blue-500 text-xs font-bold mt-1">Add Bio</button>}
                   </div>
                 )}
              </div>

              {/* Actions Grid */}
              <div className="flex justify-center md:justify-start gap-2">
                 {isLocalUser ? (
                    <>
                      <button onClick={()=>setIsEditingBio(true)} className="flex items-center gap-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 px-6 py-2 rounded-xl text-sm font-bold transition-colors"><Edit3 className="h-4 w-4"/> Edit Profile</button>
                    </>
                 ) : (
                    <>
                      <button onClick={()=>handleAction(isFriend ? 'unfriend' : hasReceivedRequest ? 'friend-accept' : 'friend-request')} disabled={hasSentRequest} className={`flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-colors ${hasSentRequest ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed' : isFriend ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                        <Users className="h-4 w-4"/> {isFriend ? 'Unfriend' : hasSentRequest ? 'Request Pending' : hasReceivedRequest ? 'Accept Request' : 'Add Friend'}
                      </button>
                      <button onClick={()=>handleAction('block')} className="flex items-center gap-2 bg-slate-200 dark:bg-slate-800 hover:bg-red-500 hover:text-white px-4 py-2 rounded-xl text-sm font-bold transition-colors">Block</button>
                    </>
                 )}
              </div>
           </div>
        </div>

        {/* POST GRID (Instagram Style) */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
           {profilePosts.length === 0 ? (
             <div className="text-center py-20 text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
               <ImageIcon className="h-10 w-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
               <p className="font-medium">No posts compiled yet.</p>
             </div>
           ) : (
             <div className="grid grid-cols-3 gap-1 md:gap-2">
                {profilePosts.map(post => (
                  <div key={post._id} onClick={() => setActivePost(post)} className="aspect-square bg-slate-200 dark:bg-slate-800 relative group cursor-pointer overflow-hidden border border-slate-100 dark:border-slate-800">
                    {post.mediaUrl ? (
                      post.mediaType === 'video' 
                       ? <video src={`http://localhost:5000${post.mediaUrl}`} className="w-full h-full object-cover" />
                       : <img src={`http://localhost:5000${post.mediaUrl}`} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full p-2 md:p-3 overflow-hidden bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                         <p className="text-[10px] md:text-xs text-center text-slate-600 dark:text-slate-400 break-words line-clamp-4">{post.caption}</p>
                      </div>
                    )}

                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-4 transition-opacity duration-200 text-white font-bold text-sm">
                       <span className="flex items-center gap-1"><Heart fill="currentColor" className="h-4 w-4" /> {post.likes?.length}</span>
                       <span className="flex items-center gap-1"><MessageCircle className="h-4 w-4" /> {post.comments?.length}</span>
                    </div>
                  </div>
                ))}
             </div>
           )}
        </div>

      </div>

      {/* Post Viewer Modal */}
      {activePost && (
         <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4" onClick={(e) => setActivePost(null)}>
            <div className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl flex flex-col md:flex-row relative" onClick={e=>e.stopPropagation()}>
               
               {/* Media Block */}
               <div className="md:w-1/2 bg-black flex items-center justify-center border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 min-h-[300px]">
                  {activePost.mediaUrl ? (
                    activePost.mediaType === 'video' ? (
                       <video src={`http://localhost:5000${activePost.mediaUrl}`} controls className="max-w-full max-h-[60vh] object-contain" />
                    ) : (
                       <img src={`http://localhost:5000${activePost.mediaUrl}`} className="max-w-full max-h-[60vh] object-contain" />
                    )
                  ) : (
                    <div className="p-8"><p className="text-white text-lg text-center font-bold">{activePost.caption}</p></div>
                  )}
               </div>

               {/* Right Details Block */}
               <div className="md:w-1/2 p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-4">
                       <div className="flex items-center gap-3">
                         {profileData.profilePicture ? (
                           <img src={`http://localhost:5000${profileData.profilePicture}`} className="w-10 h-10 rounded-full object-cover" />
                         ) : (
                           <div className="w-10 h-10 bg-gradient-to-tr from-sky-400 to-indigo-500 rounded-full flex justify-center items-center font-bold text-white text-xs">{profileData.username?.charAt(0).toUpperCase()}</div>
                         )}
                         <h3 className="font-bold text-sm">{profileData.username}</h3>
                       </div>
                       <button onClick={() => setActivePost(null)} className="text-slate-400 hover:text-slate-600 font-bold ml-auto mr-4">✕</button>
                    </div>

                    <p className="text-slate-800 dark:text-slate-200 text-sm whitespace-pre-wrap mb-6">{activePost.caption}</p>

                    <div className="flex items-center gap-6 pt-4 border-t border-slate-100 dark:border-slate-800 mb-6">
                       <span className="flex items-center gap-2 text-pink-500 font-bold text-sm"><Heart fill="currentColor" className="h-5 w-5" /> {activePost.likes?.length || 0}</span>
                       <span className="flex items-center gap-2 text-blue-500 font-bold text-sm"><MessageCircle className="h-5 w-5" /> {activePost.comments?.length || 0}</span>
                       <span className="text-xs text-slate-400 font-semibold ml-auto">{new Date(activePost.createdAt).toLocaleDateString()}</span>
                    </div>

                    <div className="space-y-3">
                       <h4 className="font-bold text-xs text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2">Comments Ledger ({activePost.comments?.length || 0})</h4>
                       {activePost.comments?.length === 0 ? (
                         <p className="text-sm text-slate-400 italic">No comments yet</p>
                       ) : (
                         <div className="max-h-40 overflow-y-auto space-y-3 pr-2">
                           {activePost.comments?.map(comment => (
                             <div key={comment._id} className="text-sm border-b border-slate-100 dark:border-slate-800 pb-2 break-words">
                                <span className="font-bold mr-2 text-slate-900 dark:text-white">User {comment.user?.toString().slice(-4)}</span>
                                <span className="text-slate-600 dark:text-slate-300">{comment.text}</span>
                             </div>
                           ))}
                         </div>
                       )}
                    </div>
                  </div>

                  {isLocalUser && (
                     <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <button onClick={() => handleDeletePost(activePost._id)} className="w-full py-3 rounded-xl font-bold border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-colors">
                          Permanently Delete Post
                        </button>
                     </div>
                  )}
               </div>
            </div>
         </div>
      )}
    </div>
  );
}
