import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../../ui/dialog';
import { Label } from '../../../ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '../../../ui/avatar';
import { AlertTriangle, Users, UserPlus, Settings, Ban, UserCheck, Loader2 } from 'lucide-react';
import { AdminLevel } from '../../adminLevel';
import { useAuth } from '../../../../context/AuthContext';
import { apiService, useApi, ApiError } from '../../../../lib/api';

type AdminStatus = 'active' | 'suspended' | 'blocked';

interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  level: AdminLevel;
  status: AdminStatus;
  createdDate: string | Date;
  lastLogin: string | Date | null;
  permissions: string[];
  createdBy: string | null;
}

interface AdminManagementProps {
  adminLevel: AdminLevel;
}

const initialFormState: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  level: AdminLevel;
  password: string;
} = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  level: 'level3',
  password: '',
};

const formatDate = (value: string | Date | null | undefined) => {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString();
};

const levelLabel: Record<AdminLevel, string> = {
  super: 'Super Admin',
  level1: 'Level 1',
  level2: 'Level 2',
  level3: 'Level 3',
};

const getLevelColor = (level: AdminLevel) => {
  switch (level) {
    case 'super':
      return 'bg-red-100 text-red-800';
    case 'level1':
      return 'bg-blue-100 text-blue-800';
    case 'level2':
      return 'bg-yellow-100 text-yellow-800';
    case 'level3':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getStatusBadgeVariant = (status: AdminStatus) => {
  switch (status) {
    case 'active':
      return 'default';
    case 'suspended':
      return 'secondary';
    case 'blocked':
      return 'destructive';
    default:
      return 'default';
  }
};

export function AdminConsole({ adminLevel }: AdminManagementProps) {
  const { token, userProfile } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formState, setFormState] = useState(initialFormState);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [roleUpdatingId, setRoleUpdatingId] = useState<string | null>(null);

  const { data, loading, error, refetch } = useApi(
    () => apiService.getAdmins(token),
    [token],
    { skip: !token }
  );

  useEffect(() => {
    if (data?.admins) {
      setAdmins(data.admins);
    }
  }, [data]);

  const filteredAdmins = useMemo(() => {
    return admins.filter((admin) => {
      const matchesLevel = levelFilter === 'all' || admin.level === levelFilter;
      const matchesStatus = statusFilter === 'all' || admin.status === statusFilter;
      return matchesLevel && matchesStatus;
    });
  }, [admins, levelFilter, statusFilter]);

  const totalAdmins = admins.length;
  const activeAdmins = admins.filter((a) => a.status === 'active').length;
  const superAdmins = admins.filter((a) => a.level === 'super').length;
  const level1Admins = admins.filter((a) => a.level === 'level1').length;

  const handleInputChange =
    (field: keyof typeof formState) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setFormState((prev) => ({
        ...prev,
        [field]: event.target.value,
      }));
    };

  const handleCreateAdmin = async () => {
    setSubmissionError(null);
    setIsSubmitting(true);
    try {
      const response = await apiService.createAdmin(formState, token);
      setAdmins((prev) => [response.admin, ...prev]);
      setIsCreateDialogOpen(false);
      setFormState(initialFormState);
      await refetch();
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Failed to create admin. Please try again.';
      setSubmissionError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (adminId: string, newStatus: AdminStatus) => {
    setStatusUpdatingId(adminId);
    try {
      const response = await apiService.updateAdminStatus(adminId, newStatus, token);
      setAdmins((prev) =>
        prev.map((admin) => (admin.id === adminId ? response.admin : admin))
      );
    } catch (err) {
      console.error('Failed to update admin status', err);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleLevelChange = async (adminId: string, newLevel: AdminLevel) => {
    setRoleUpdatingId(adminId);
    try {
      const response = await apiService.updateAdminLevel(adminId, newLevel, token);
      setAdmins((prev) =>
        prev.map((admin) => (admin.id === adminId ? response.admin : admin))
      );
    } catch (err) {
      console.error('Failed to update admin level', err);
    } finally {
      setRoleUpdatingId(null);
    }
  };

  if (adminLevel !== 'super') {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">
              Admin management is only available to Super Admin users.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Sign in to manage admin users.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Admin Management</h1>
          <p className="text-muted-foreground">
            Manage admin users and their permissions (Super Admin only)
          </p>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Create Admin
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Admin</DialogTitle>
              <DialogDescription>Add a new admin user to the platform</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={formState.firstName}
                    onChange={handleInputChange('firstName')}
                    placeholder="Enter first name"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={formState.lastName}
                    onChange={handleInputChange('lastName')}
                    placeholder="Enter last name"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formState.email}
                  onChange={handleInputChange('email')}
                  placeholder="Enter email address"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formState.phone}
                  onChange={handleInputChange('phone')}
                  placeholder="Enter phone number"
                />
              </div>
              <div>
                <Label htmlFor="password">Temporary Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={formState.password}
                  onChange={handleInputChange('password')}
                  placeholder="Set a temporary password"
                />
              </div>
              <div>
                <Label htmlFor="level">Admin Level</Label>
                <Select
                  value={formState.level}
                  onValueChange={(value: AdminLevel) =>
                    setFormState((prev) => ({ ...prev, level: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select admin level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="level3">Level 3 Admin</SelectItem>
                    <SelectItem value="level2">Level 2 Admin</SelectItem>
                    <SelectItem value="level1">Level 1 Admin</SelectItem>
                    <SelectItem value="super">Super Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {submissionError && (
                <p className="text-sm text-destructive">{submissionError}</p>
              )}
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  setSubmissionError(null);
                  setFormState(initialFormState);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateAdmin} disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Admin
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Admins</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{totalAdmins}</div>
            <p className="text-xs text-muted-foreground">All admin users</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Active Admins</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{activeAdmins}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Super Admins</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{superAdmins}</div>
            <p className="text-xs text-muted-foreground">Full access</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Level 1 Admins</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{level1Admins}</div>
            <p className="text-xs text-muted-foreground">Financial controllers</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Admin Users</CardTitle>
          <CardDescription>Manage admin accounts and permissions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="super">Super Admin</SelectItem>
                <SelectItem value="level1">Level 1 Admin</SelectItem>
                <SelectItem value="level2">Level 2 Admin</SelectItem>
                <SelectItem value="level3">Level 3 Admin</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error && (
            <div className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admin</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead className="w-[180px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin mb-2" />
                      Loading admins…
                    </TableCell>
                  </TableRow>
                )}
                {!loading && filteredAdmins.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                      No admins match the current filters.
                    </TableCell>
                  </TableRow>
                )}
                {filteredAdmins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={undefined} alt={`${admin.firstName} ${admin.lastName}`} />
                          <AvatarFallback>
                            {(admin.firstName?.[0] ?? '').toUpperCase()}
                            {(admin.lastName?.[0] ?? '').toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {admin.firstName} {admin.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">{admin.email}</p>
                          <p className="text-xs text-muted-foreground">{admin.id}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 text-xs rounded-full ${getLevelColor(admin.level)}`}>
                        {levelLabel[admin.level]}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(admin.status)} className="capitalize">
                        {admin.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(admin.createdDate)}</TableCell>
                    <TableCell>{formatDate(admin.lastLogin)}</TableCell>
                    <TableCell>{admin.createdBy ?? '—'}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Select
                          value={admin.level}
                          disabled={roleUpdatingId === admin.id || admin.id === userProfile?.id}
                          onValueChange={(value: AdminLevel) => handleLevelChange(admin.id, value)}
                        >
                          <SelectTrigger className="w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="level3">Level 3</SelectItem>
                            <SelectItem value="level2">Level 2</SelectItem>
                            <SelectItem value="level1">Level 1</SelectItem>
                            <SelectItem value="super">Super</SelectItem>
                          </SelectContent>
                        </Select>

                        <Button
                          variant="outline"
                          size="sm"
                          disabled={statusUpdatingId === admin.id || admin.id === userProfile?.id}
                          onClick={() =>
                            handleStatusChange(
                              admin.id,
                              admin.status === 'active' ? 'suspended' : 'active'
                            )
                          }
                        >
                          {statusUpdatingId === admin.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : admin.status === 'active' ? (
                            <Ban className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permission Levels</CardTitle>
          <CardDescription>Overview of admin permission levels</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="p-4 border rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <span className={`px-2 py-1 text-xs rounded-full ${getLevelColor('super')}`}>
                  Super Admin
                </span>
              </div>
              <ul className="text-sm space-y-1">
                <li>• Full platform access</li>
                <li>• Finance management</li>
                <li>• Admin management</li>
                <li>• System configuration</li>
                <li>• All user operations</li>
              </ul>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <span className={`px-2 py-1 text-xs rounded-full ${getLevelColor('level1')}`}>
                  Level 1 Admin
                </span>
              </div>
              <ul className="text-sm space-y-1">
                <li>• Loan disbursement</li>
                <li>• Wallet oversight</li>
                <li>• High-value approvals</li>
                <li>• Grant management</li>
                <li>• Financial reporting</li>
              </ul>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <span className={`px-2 py-1 text-xs rounded-full ${getLevelColor('level2')}`}>
                  Level 2 Admin
                </span>
              </div>
              <ul className="text-sm space-y-1">
                <li>• Loan management</li>
                <li>• Procurement oversight</li>
                <li>• User management</li>
                <li>• Order management</li>
                <li>• Financial reports</li>
              </ul>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <span className={`px-2 py-1 text-xs rounded-full ${getLevelColor('level3')}`}>
                  Level 3 Admin
                </span>
              </div>
              <ul className="text-sm space-y-1">
                <li>• User support</li>
                <li>• Order tracking</li>
                <li>• Basic reports</li>
                <li>• Content management</li>
                <li>• Limited access</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminConsole;