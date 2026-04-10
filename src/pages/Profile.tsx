import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, updateProfile, uploadAvatar, signOut } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [email] = useState(user?.email || '');
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(user?.avatar);

  useEffect(() => {
    setName(user?.name || '');
    setAvatarPreview(user?.avatar);
  }, [user]);

  const handleSave = async () => {
    try {
      // If avatarPreview looks like a data URL, upload it first to get a server URL
      let avatarToSave = avatarPreview;
      if (avatarPreview && avatarPreview.startsWith('data:')) {
        const res = await uploadAvatar(avatarPreview);
        if (res.success) avatarToSave = res.url;
      }
      const res = await updateProfile({ name, avatar: avatarToSave });
      if (res.success) {
        toast({ title: 'Profile updated', description: 'Your profile was saved.' });
      } else {
        toast({ title: 'Error', description: res.error || 'Failed to update profile', variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to save profile', variant: 'destructive' });
    }
  };

  const handleSignOut = () => {
    signOut();
    toast({ title: 'Signed out', description: 'You have been signed out.' });
    navigate('/login');
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-4 lg:p-6">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div>
              <Label>Email</Label>
              <Input value={email} readOnly />
            </div>

            <div>
              <Label>Avatar</Label>
              <div className="flex items-center gap-4 mt-2">
                <div className="w-16 h-16">
                  <Avatar>
                    <AvatarImage src={avatarPreview} />
                    <AvatarFallback>{(name || 'U').charAt(0)}</AvatarFallback>
                  </Avatar>
                </div>
                <input type="file" accept="image/*" onChange={handleAvatarChange} />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => navigate(-1)}>Close</Button>
              <Button variant="outline" onClick={handleSignOut}>Sign Out</Button>
              <Button variant="hero" onClick={handleSave}>Save</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
