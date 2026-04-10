import React, { useEffect, useState } from 'react';
import { Bell, Search, Menu } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { mockUser, mockActivities } from '@/data/mockData';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

interface TopHeaderProps {
  onMenuClick?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onMenuClick }) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, updateProfile, signOut } = useAuth();

  // Notifications state
  const [notifications, setNotifications] = useState(() => {
    try {
      const raw = localStorage.getItem('notifications');
      if (raw) return JSON.parse(raw);
    } catch (e) {
      // ignore
    }
    // initialize from mock activities
    return mockActivities.map((a) => ({ ...a, read: false }));
  });

  useEffect(() => {
    try {
      localStorage.setItem('notifications', JSON.stringify(notifications));
    } catch (e) {
      // ignore
    }
  }, [notifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

  const handleNotificationClick = (item: any) => {
    // navigate based on type
    if (item.caseId) {
      navigate(`/citizen/cases/${item.caseId}`);
    } else if (item.documentId) {
      navigate(`/citizen/documents/${item.documentId}`);
    }
    markAsRead(item.id);
  };

  const [profileOpen, setProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState(user?.name || '');

  useEffect(() => {
    setDraftName(user?.name || '');
  }, [user]);

  const saveProfile = async () => {
    const res = await updateProfile({ name: draftName });
    if (res.success) {
      toast({ title: 'Profile saved', description: 'Your display name was updated.' });
      setProfileOpen(false);
    } else {
      toast({ title: 'Error', description: res.error || 'Failed to save', variant: 'destructive' });
    }
  };

  const handleSignOut = () => {
    signOut();
    toast({ title: 'Signed out', description: 'You have been signed out.' });
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </Button>

        {/* Greeting - Desktop */}
        <div className="hidden lg:block">
          <p className="text-sm text-muted-foreground">{getGreeting()}</p>
          <h2 className="font-semibold text-foreground">{user?.name || mockUser.name}</h2>
        </div>

        {/* Search Bar - Desktop */}
        <div className="hidden md:flex flex-1 max-w-md mx-8">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search cases, documents, rights..."
              className="pl-10 bg-muted/50 border-0 focus-visible:bg-card"
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Mobile Search */}
          <Button variant="ghost" size="icon" className="md:hidden">
            <Search className="w-5 h-5" />
          </Button>

          {/* Notifications */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-semibold text-white bg-accent rounded-full">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>

            <PopoverContent>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium">Notifications</h4>
                <button className="text-sm text-muted-foreground hover:underline" onClick={markAllRead}>Mark all read</button>
              </div>
              <div className="space-y-2 max-h-60 overflow-auto">
                {notifications.length === 0 && <div className="text-sm text-muted-foreground">No notifications</div>}
                {notifications.map((n: any) => (
                  <div
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`p-2 rounded-md cursor-pointer hover:bg-muted/50 ${n.read ? 'opacity-70' : 'bg-card/0'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-sm">{n.title}</div>
                        <div className="text-xs text-muted-foreground">{n.description}</div>
                      </div>
                      <div className="text-xs text-muted-foreground ml-2">{new Date(n.timestamp).toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Profile Avatar */}
          <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
            <DialogTrigger asChild>
              <button className="w-9 h-9 rounded-full overflow-hidden">
                <Avatar>
                  <AvatarImage src={user?.avatar} />
                  <AvatarFallback>{(user?.name || 'U').charAt(0)}</AvatarFallback>
                </Avatar>
              </button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>Profile</DialogTitle>
                <DialogDescription>View and update your profile details</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div>
                  <Label>Name</Label>
                  <Input value={draftName} onChange={(e) => setDraftName(e.target.value)} />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input value={user.email || ''} readOnly />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button variant="ghost" onClick={() => setProfileOpen(false)}>Close</Button>
                  <Button variant="outline" onClick={() => { setProfileOpen(false); navigate('/profile'); }}>Open Profile Page</Button>
                  <Button variant="outline" onClick={handleSignOut}>Sign Out</Button>
                  <Button variant="hero" onClick={saveProfile}>Save</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
};
