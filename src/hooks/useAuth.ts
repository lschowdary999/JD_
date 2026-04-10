import { useEffect, useState } from 'react';
import { authApi } from '@/services/api';
import { mockUser } from '@/data/mockData';

export function useAuth() {
  const [user, setUser] = useState<any>(() => {
    try {
      const raw = localStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : mockUser;
    } catch (e) {
      return mockUser;
    }
  });

  useEffect(() => {
    try {
      if (user) localStorage.setItem('currentUser', JSON.stringify(user));
    } catch (e) {}
  }, [user]);

  const updateProfile = async (payload: { name?: string; email?: string; avatar?: string }) => {
    if (!user || !user.id) return { success: false, error: 'No user' };
    const res = await authApi.updateProfile(user.id, payload);
    if (res.success && res.data && res.data.user) {
      const updated = { ...user, ...res.data.user };
      setUser(updated);
      return { success: true, user: updated };
    }
    return { success: false, error: res.error || 'Failed' };
  };

  const uploadAvatar = async (dataUrl: string) => {
    const res = await authApi.uploadAvatar(dataUrl);
    if (res.success && res.data) return { success: true, url: res.data.url };
    return { success: false, error: res.error };
  };

  const signOut = () => {
    try {
      localStorage.removeItem('currentUser');
    } catch (e) {}
    setUser(null);
  };

  return { user, setUser, updateProfile, uploadAvatar, signOut } as const;
}
