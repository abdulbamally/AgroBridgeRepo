import { useState } from "react";
import { FixedNavigation } from '@/components/navigation/FixedNavigation'
import { SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/UI_codes/app-sidebar'
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

interface Notifications {
  id: string;
  title: string;
  message: string;
  read: boolean;
}

interface AdminDashboardProps {
  onNavigate?: (page: string) => void;
  notifications: Notifications[];
}





export function AdminDashboard({ 
  onNavigate,
  notifications
}: AdminDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const {userProfile} = useAuth()
 
  const handleNavigation = (page: string) => {
    onNavigate?.(page);
    setSidebarOpen(false);
  };



  return (
       <div className="min-h-screen">
          {/* Fixed Navigation */}
          <FixedNavigation
            onMenuClick={() => setSidebarOpen(true)}
            notificationCount={3}
            userProfile={userProfile}
          />
    
          {/* Main Layout Container - Add top padding for fixed nav */}
          <div className='flex pt-16 min-h-screen'>
            {/* Sidebar Container */}
            <div className='fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 z-30'>
              <SidebarProvider open={sidebarOpen}>
                <AppSidebar className="h-full" />
              </SidebarProvider>
            </div>
    
            {/* Main Content - Add left margin to account for fixed sidebar */}
            <div className="flex-1 ml-69">
              <Outlet />
            </div>
          </div>
        </div>
  );
}
