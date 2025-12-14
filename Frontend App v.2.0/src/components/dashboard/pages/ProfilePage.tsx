import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { Badge } from "../../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import { Alert, AlertDescription } from "../../ui/alert";
import {
  User,
  Camera,
  Save,
  Shield,
  Bell,
  Smartphone,
  Mail,
  MapPin,
  Calendar,
  AlertCircle,
  Loader2
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { apiService, useApi } from "../../../lib/api";

interface User {
  id: string;
  accountType: string;
  firstName: string;
  surname: string;
  email: string;
}

interface ProfilePageProps {
  user: User;
}

export function ProfilePage() {
  const { userProfile, token, currentUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Fetch user profile data from backend
  const {
    data: userData,
    loading: profileLoading,
    error: profileError,
    refetch: refetchProfile
  } = useApi(
    () => (token && currentUser?.uid) ? apiService.getUserProfile(currentUser.uid, token) : Promise.resolve(null),
    [token, currentUser?.uid]
  );

  const [profileData, setProfileData] = useState({
    firstName: userProfile?.firstName || '',
    surname: userProfile?.lastName || '',
    email: userProfile?.email || '',
    phone: '',
    address: '',
    dateOfBirth: '',
    bio: ''
  });

  // Update profile data when userData is loaded
  useEffect(() => {
    if (userData) {
      setProfileData({
        firstName: userData.firstName || userProfile?.firstName || '',
        surname: userData.surName || userProfile?.lastName || '',
        email: userData.email || userProfile?.email || '',
        phone: userData.phoneNumber || '',
        address: userData.address || '',
        dateOfBirth: userData.dateOfBirth ? new Date(userData.dateOfBirth).toISOString().split('T')[0] : '',
        bio: ''
      });
    }
  }, [userData, userProfile]);

  const handleSave = async () => {
    if (!token || !currentUser?.uid) {
      setSaveError('Not authenticated');
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      await apiService.put(`/users/profile/${currentUser.uid}`, {
        firstName: profileData.firstName,
        surName: profileData.surname,
        phoneNumber: profileData.phone,
        address: profileData.address,
        dateOfBirth: profileData.dateOfBirth ? new Date(profileData.dateOfBirth).toISOString() : null
      }, token);

      setSaveSuccess(true);
      setIsEditing(false);
      refetchProfile();

      // Clear success message after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const getAccountTypeDisplay = (type?: string) => {
    const normalizedType = type?.toLowerCase();
    switch (normalizedType) {
      case "farmer":
        return { label: "Farmer", color: "bg-green-600" };
      case "customer":
        return { label: "Customer", color: "bg-blue-600" };
      case "business":
      case "business_entity":
        return { label: "Business Entity", color: "bg-purple-600" };
      case "supplier":
        return { label: "Supplier", color: "bg-orange-600" };
      case "labor_worker":
        return { label: "Labor Worker", color: "bg-red-600" };
      case "delivery_partner":
      case "delivery_person":
        return { label: "Delivery Person", color: "bg-indigo-600" };
      default:
        return { label: "User", color: "bg-gray-600" };
    }
  };

  const accountTypeInfo = getAccountTypeDisplay(userProfile?.role);

  if (profileLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Profile Settings</h2>
        <p className="text-muted-foreground">Manage your account information and preferences</p>
      </div>

      {saveSuccess && (
        <Alert className="bg-green-50 border-green-200">
          <AlertDescription className="text-green-800">
            Profile updated successfully!
          </AlertDescription>
        </Alert>
      )}

      {saveError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}

      {profileError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load profile data: {profileError}
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          {/* Profile Header */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <div className="relative">
                  <Avatar className="w-24 h-24">
                    <AvatarImage src="/placeholder-avatar.jpg" />
                    <AvatarFallback className="text-lg">
                      {profileData.firstName?.charAt(0) || ''}{profileData.surname?.charAt(0) || ''}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    size="icon"
                    variant="outline"
                    className="absolute -bottom-2 -right-2 w-8 h-8"
                  >
                    <Camera className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-xl font-semibold">
                      {profileData.firstName} {profileData.surname}
                    </h3>
                    <Badge className={accountTypeInfo.color}>
                      {accountTypeInfo.label}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mb-3">{profileData.bio}</p>
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <div className="flex items-center">
                      <Mail className="w-4 h-4 mr-1" />
                      {profileData.email}
                    </div>
                    <div className="flex items-center">
                      <Smartphone className="w-4 h-4 mr-1" />
                      {profileData.phone}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      {profileData.address}
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => setIsEditing(!isEditing)}
                  variant={isEditing ? "outline" : "default"}
                >
                  {isEditing ? "Cancel" : "Edit Profile"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Profile Form */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Update your personal details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={profileData.firstName}
                    onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                    disabled={!isEditing}
                  />
                </div>
                <div>
                  <Label htmlFor="surname">Surname</Label>
                  <Input
                    id="surname"
                    value={profileData.surname}
                    onChange={(e) => setProfileData(prev => ({ ...prev, surname: e.target.value }))}
                    disabled={!isEditing}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={profileData.email}
                  onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                  disabled={true}
                  className="bg-muted"
                />
                <CardDescription className="mt-1">Email cannot be changed</CardDescription>
              </div>

              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={profileData.phone}
                  onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                  disabled={!isEditing}
                />
              </div>

              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={profileData.address}
                  onChange={(e) => setProfileData(prev => ({ ...prev, address: e.target.value }))}
                  disabled={!isEditing}
                />
              </div>

              <div>
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={profileData.dateOfBirth}
                  onChange={(e) => setProfileData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                  disabled={!isEditing}
                />
              </div>

              <div>
                <Label htmlFor="bio">Bio</Label>
                <Input
                  id="bio"
                  value={profileData.bio}
                  onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
                  disabled={!isEditing}
                  placeholder="Tell us about yourself..."
                />
              </div>

              {isEditing && (
                <div className="flex space-x-2">
                  <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsEditing(false);
                      setSaveError(null);
                      setSaveSuccess(false);
                      // Reset to original data
                      if (userData) {
                        setProfileData({
                          firstName: userData.firstName || userProfile?.firstName || '',
                          surname: userData.surName || userProfile?.lastName || '',
                          email: userData.email || userProfile?.email || '',
                          phone: userData.phoneNumber || '',
                          address: userData.address || '',
                          dateOfBirth: userData.dateOfBirth ? new Date(userData.dateOfBirth).toISOString().split('T')[0] : '',
                          bio: ''
                        });
                      }
                    }}
                    disabled={isSaving}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                Security Settings
              </CardTitle>
              <CardDescription>Manage your account security</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input id="currentPassword" type="password" placeholder="Enter current password" />
              </div>
              <div>
                <Label htmlFor="newPassword">New Password</Label>
                <Input id="newPassword" type="password" placeholder="Enter new password" />
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input id="confirmPassword" type="password" placeholder="Confirm new password" />
              </div>
              <Button>Update Password</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Two-Factor Authentication</CardTitle>
              <CardDescription>Add an extra layer of security to your account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">SMS Authentication</p>
                  <p className="text-sm text-muted-foreground">Receive codes via SMS</p>
                </div>
                <Button variant="outline">Enable</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="w-5 h-5 mr-2" />
                Notification Preferences
              </CardTitle>
              <CardDescription>Choose how you want to be notified</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Order Updates</p>
                  <p className="text-sm text-muted-foreground">Get notified about order status changes</p>
                </div>
                <input type="checkbox" defaultChecked className="scale-125" />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Market Alerts</p>
                  <p className="text-sm text-muted-foreground">Receive alerts about price changes and new products</p>
                </div>
                <input type="checkbox" defaultChecked className="scale-125" />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Loan Reminders</p>
                  <p className="text-sm text-muted-foreground">Get reminded about upcoming loan payments</p>
                </div>
                <input type="checkbox" defaultChecked className="scale-125" />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Email Newsletter</p>
                  <p className="text-sm text-muted-foreground">Receive weekly agricultural tips and news</p>
                </div>
                <input type="checkbox" className="scale-125" />
              </div>

              <Button>Save Preferences</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}