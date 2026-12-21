"use client";

import React, { useState, useEffect } from 'react';
import { Edit3, Save, X, Heart, MapPin, Calendar, Star, Camera, Settings, User, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAppDispatch } from '@/lib/redux/hooks';
import { setUserSuccess } from '@/lib/redux/slices/userSlice';
import useAuthRedux from '@/hooks/useAuthRedux';
import api, { hasSession, loginAddress, saves, type SavedPlace } from '@/lib/api';
import apiService, { type Trip } from '@/lib/planner-api';
import { avatarUrl, shrinkPicture } from '@/lib/avatar';

type Profile = { username: string; email?: string; bio?: string; avatar?: string | null; createdAt?: string; totalTrips?: number };

const input = 'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all';

/** Password change and account deletion. */
function AccountSettings({ email }: { email?: string }) {
  const { logout } = useAuthRedux();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const changePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get('newPassword') !== data.get('again')) {
      toast.error('The new passwords do not match');
      return;
    }
    setBusy(true);
    try {
      await api.patch('/users/password', {
        currentPassword: data.get('currentPassword'),
        newPassword: data.get('newPassword'),
      });
      form.reset();
      toast.success('Password changed');
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get('password');
    setBusy(true);
    try {
      await api.delete('/users/account', { data: { password } });
      logout();
      window.location.href = '/';
    } catch (error) {
      toast.error((error as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8 space-y-10">
      <form onSubmit={changePassword} className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">Change password</h2>
        {email && <p className="text-gray-600">Signed in as {email}</p>}
        <input className={input} type="password" name="currentPassword" placeholder="Current password" aria-label="Current password" autoComplete="current-password" required />
        <input className={input} type="password" name="newPassword" placeholder="New password (at least 8 characters)" aria-label="New password" autoComplete="new-password" minLength={8} required />
        <input className={input} type="password" name="again" placeholder="New password again" aria-label="New password again" autoComplete="new-password" required />
        <button disabled={busy} className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50">Change password</button>
      </form>
      <div className="border-t pt-6 space-y-4">
        <h2 className="text-xl font-bold text-gray-900">Delete account</h2>
        <p className="text-gray-600">This removes your profile, trips, stops and saved places for good.</p>
        {deleting ? (
          <form onSubmit={deleteAccount} className="space-y-4">
            <input className={input} type="password" name="password" placeholder="Your password" aria-label="Your password" autoComplete="current-password" required />
            <div className="flex gap-3">
              <button disabled={busy} className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50">Delete for good</button>
              <button type="button" onClick={() => setDeleting(false)} className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300">Cancel</button>
            </div>
          </form>
        ) : (
          <button onClick={() => setDeleting(true)} className="border border-red-300 text-red-700 px-6 py-3 rounded-lg hover:bg-red-50">Delete my account</button>
        )}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [user, setUser] = useState<Profile>({ username: '' });
  const [savedItems, setSavedItems] = useState<SavedPlace[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null);
  const [serverError, setServerError] = useState('');
  const [activeTab, setActiveTab] = useState('profile');

  const load = async () => {
    setServerError('');
    try {
      const [profile, saved, tripList] = await Promise.all([api.get('/users/profile'), saves.list(), apiService.getTrips()]);
      setUser(profile.data.data.user);
      dispatch(setUserSuccess(profile.data.data.user));
      setSavedItems(saved);
      setTrips(tripList);
      setReady(true);
    } catch (error) {
      if ((error as { status?: number }).status === 401) router.replace(loginAddress());
      else setServerError((error as Error).message);
    }
  };

  useEffect(() => {
    if (hasSession()) load();
    else router.replace(loginAddress());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startEditing = () => {
    setUsername(user.username);
    setBio(user.bio || '');
    setPicture(null);
    setEditMode(true);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const blob = await shrinkPicture(file);
      setPicture({ blob, url: URL.createObjectURL(blob) });
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('bio', bio);
      if (picture) formData.append('avatar', picture.blob, 'avatar.jpg');
      const { data } = await api.patch('/users/update', formData);
      const updated = { ...user, ...data.data.user };
      setUser(updated);
      dispatch(setUserSuccess(updated));
      setPicture(null);
      setEditMode(false);
      toast.success('Profile updated');
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const avatarSrc = (editMode && picture?.url) || avatarUrl(user.avatar, user.username);

  const recent = [
    ...savedItems.map((item) => ({ id: item._id, text: `Saved ${item.name || 'a place'}`, at: item.createdAt, color: 'bg-blue-600' })),
    ...trips.map((trip) => ({ id: trip._id, text: `Created the trip ${trip.name}`, at: trip.createdAt || '', color: 'bg-green-600' })),
  ].filter((item) => item.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);

  const openPlace = (item: SavedPlace) => {
    if (item.activityId.startsWith('city-')) router.push(`/city/${item.activityId.slice(5)}`);
    else {
      const query = item.latitude != null && item.longitude != null ? `${item.latitude},${item.longitude}` : item.name || '';
      window.open(`https://www.google.com/maps?q=${encodeURIComponent(query)}`, '_blank', 'noopener');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Your Travel Profile</h1>
          <p className="text-gray-600">Manage your travel adventures and saved destinations</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-8 w-fit max-w-full overflow-x-auto">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center space-x-2 px-3 sm:px-4 py-2 rounded-md whitespace-nowrap transition-all ${
              activeTab === 'profile' 
                ? 'bg-white shadow-sm text-blue-600' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <User size={18} />
            <span>Profile</span>
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex items-center space-x-2 px-3 sm:px-4 py-2 rounded-md whitespace-nowrap transition-all ${
              activeTab === 'saved' 
                ? 'bg-white shadow-sm text-blue-600' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Heart size={18} />
            <span>Saved</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center space-x-2 px-3 sm:px-4 py-2 rounded-md whitespace-nowrap transition-all ${
              activeTab === 'settings'
                ? 'bg-white shadow-sm text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>

        {serverError ? (
          <div className="bg-red-50 border border-red-200 rounded-xl shadow-lg p-6 mb-6">
            <div className="flex items-center space-x-3">
              <AlertCircle className="text-red-500" size={24} />
              <div>
                <h2 className="text-xl font-semibold text-red-700 mb-1">Your profile could not be loaded</h2>
                <p className="text-red-600 mb-4">{serverError}</p>
                <button 
                  onClick={load}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        ) : !ready ? (
          <div className="flex justify-center py-20" role="status" aria-label="Loading">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {activeTab === 'profile' && (
                <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
                  {editMode ? (
                    <form onSubmit={handleUpdateProfile} className="space-y-6">
                      <div className="flex flex-col items-center mb-6">
                        <div className="relative w-32 h-32 mb-4">
                          <div className="h-32 w-32 rounded-full overflow-hidden border-4 border-blue-100">
                            <img
                              src={avatarSrc}
                              alt={user?.username || "Profile"}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-colors shadow-lg">
                            <Camera size={16} />
                          </label>
                          <input 
                            id="avatar-upload" 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={handleAvatarChange}
                          />
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                            Username
                          </label>
                          <input
                            id="username" 
                            minLength={3}
                            maxLength={30}
                            value={username} 
                            onChange={(e) => setUsername(e.target.value)} 
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            required 
                          />
                        </div>
                        <div>
                          <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-2">
                            Bio
                          </label>
                          <textarea
                            id="bio" 
                            maxLength={500}
                            value={bio} 
                            onChange={(e) => setBio(e.target.value)} 
                            rows={3}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          />
                        </div>
                      </div>

                      <div className="flex space-x-3 pt-4">
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {loading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <Save size={18} />
                              <span>Save Changes</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button" 
                          onClick={() => setEditMode(false)}
                          className="flex items-center space-x-2 bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition-colors"
                        >
                          <X size={18} />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6 mb-6">
                        <div className="relative">
                          <div className="h-32 w-32 rounded-full overflow-hidden border-4 border-blue-100">
                            <img
                              src={avatarSrc}
                              alt={user?.username || "Profile"}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        </div>
                        <div className="flex-1">
                          <h2 className="text-3xl font-bold text-gray-900 mb-2">{user?.username}</h2>
                          <p className="text-gray-600 mb-4">{user.bio || 'No bio yet. Tell others how you like to travel.'}</p>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span className="flex items-center space-x-1">
                              <Calendar size={16} />
                              <span>
                                Joined{ ' '}{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric'
                                }) : ''}

                              </span>
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={startEditing}
                          className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <Edit3 size={18} />
                          <span>Edit Profile</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg">
                          <div className="flex items-center space-x-2 mb-1">
                            <MapPin className="text-blue-600" size={20} />
                            <span className="text-sm font-medium text-gray-600">Trips</span>
                          </div>
                          <p className="text-2xl font-bold text-gray-900">{user?.totalTrips || 0}</p>
                        </div>
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-lg">
                          <div className="flex items-center space-x-2 mb-1">
                            <Star className="text-green-600" size={20} />
                            <span className="text-sm font-medium text-gray-600">Favorites</span>
                          </div>
                          <p className="text-2xl font-bold text-gray-900">{savedItems.length}</p>
                        </div>
                      </div>

                      <div className="border-t pt-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Saved Places</h3>
                        <p className="text-sm text-gray-600">{savedItems.length} item{savedItems.length === 1 ? '' : 's'} saved. View and manage them on the <button onClick={() => router.push('/saved')} className="text-blue-600 hover:underline">Saved page</button>.</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeTab === 'saved' && (
                <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Saved Destinations</h2>
                    <div className="flex items-center space-x-2 text-blue-600">
                      <Heart size={20} />
                      <span className="font-medium">{savedItems.length} Saved</span>
                    </div>
                  </div>

                  {savedItems.length === 0 ? (
                    <div className="text-center py-12">
                      <Heart size={48} className="mx-auto text-gray-300 mb-4" />
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">No saved destinations yet</h3>
                      <p className="text-gray-600 mb-4">Start saving your favorite travel spots!</p>
                      <button onClick={() => router.push('/explore')} className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
                        Explore Destinations
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {savedItems.map((item) => (
                        <div key={item._id} className="bg-gray-50 rounded-xl overflow-hidden hover:shadow-lg transition-shadow">
                          <div className="h-48 overflow-hidden">
                            {item.imageUrl ? (
                              <img 
                                src={item.imageUrl} 
                                alt={item.name || 'Saved item'}
                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                                <MapPin className="text-gray-400" size={32} />
                              </div>
                            )}
                          </div>
                          <div className="p-4">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="font-semibold text-gray-900">{item.name || 'Saved item'}</h3>
                              <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full capitalize">
                                {item.type || 'item'}
                              </span>
                            </div>
                            <div className="flex items-center space-x-1 text-gray-600 mb-3">
                              <MapPin size={14} />
                              <span className="text-sm line-clamp-1">{item.description || 'No description'}</span>
                            </div>
                            <button onClick={() => openPlace(item)} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
                              {item.activityId.startsWith('city-') ? 'See the city' : 'Show on the map'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && <AccountSettings email={user.email} />}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <button onClick={() => setActiveTab('settings')} className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                    <Settings className="text-gray-600" size={20} />
                    <span className="text-gray-700">Account Settings</span>
                  </button>
                  <button onClick={() => router.push('/saved')} className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                    <Heart className="text-gray-600" size={20} />
                    <span className="text-gray-700">Saved Places</span>
                  </button>
                  <button onClick={() => router.push('/planner')} className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                    <MapPin className="text-gray-600" size={20} />
                    <span className="text-gray-700">My Trips</span>
                  </button>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Recent Activity</h3>
                <div className="space-y-4">
                  {recent.length === 0 && <p className="text-sm text-gray-500">Saved places and new trips show up here.</p>}
                  {recent.map((item) => (
                    <div key={item.id} className="flex items-start space-x-3">
                      <div className={`w-2 h-2 shrink-0 rounded-full mt-2 ${item.color}`}></div>
                      <div>
                        <p className="text-sm text-gray-700">{item.text}</p>
                        <p className="text-xs text-gray-500">{new Date(item.at).toLocaleDateString('en', { dateStyle: 'medium' })}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
