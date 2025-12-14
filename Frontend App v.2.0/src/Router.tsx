import React from "react";
import { createBrowserRouter, RouterProvider, Outlet, Navigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from "./components/UI_codes/Header";
import { LandingPage } from "./components/UI_codes/LandingPage";
import SignupForm from "./components/signup/SignupForm";
import { SigninForm } from "./components/auth/SigninForm";
import { UserDashboard } from "./components/dashboard/UserDashboard";
import { Overview } from "./components/dashboard/pages/Overview";
import { ProfilePage } from "./components/dashboard/pages/ProfilePage";
import { WalletPage } from "./components/dashboard/pages/WalletPage";
import { Loans } from "./components/dashboard/pages/Loans";
import { Market } from "./components/dashboard/pages/Market";
import Orders from "./components/admin/dashboard/pages/Orders";
import { MyProducts } from "./components/dashboard/pages/MyProducts";
import { LabourRequests } from "./components/dashboard/pages/LabourRequests";
import { DeliveryRequests } from "./components/dashboard/pages/DeliveryRequests";
import { LoanApplicationForm } from "./components/dashboard/forms/LoanApplicationForm";
import { useAuth } from "./context/AuthContext";
import { useEffect, useState } from "react";
import { getAccountTypeForUser } from "./context/userAccountType";
import { AdminLandingPage } from "./components/admin/AdminLandingPage";
import { AdminDashboard } from "./components/admin/AdminDashboardLayOut";
import LoanViewer from "./components/admin/dashboard/pages/LoanViewer";
import LoanManagement from "./components/admin/dashboard/pages/LoanManagement";
import LoanRepaymentTracker from "./components/admin/dashboard/pages/LoanRepaymentTracker";
import Users from "./components/admin/dashboard/pages/Users";
import UserPrifleViewer from "./components/admin/dashboard/pages/UserProfileViewer";
import Dashboard from "./components/admin/dashboard/pages/Dashboard";
import OrderViewer from "./components/admin/dashboard/pages/OrderViewer";
import WalletViewer from "./components/admin/dashboard/pages/WalletViewer";
import WalletManagement from "./components/admin/dashboard/pages/WalletManagement";
import MarketViewer from "./components/admin/dashboard/pages/MarketViewer";
import Markets from "./components/admin/dashboard/pages/Markets";
import Partners from "./components/admin/dashboard/pages/Partners";
import Investors from "./components/admin/dashboard/pages/Investors";
import InvestorViewer from "./components/admin/dashboard/pages/InvestoreViewer";
import Finance from "./components/admin/dashboard/pages/Finance";
import Procurements from "./components/admin/dashboard/pages/Procurements";
import Farmers from "./components/admin/dashboard/pages/Farmers";
import AdminConsole from "./components/admin/dashboard/pages/AdminConsole";
import SubsidyAndGrants from "./components/admin/dashboard/pages/SubsidyAndGrants";
import AdminSignInPage from "./components/admin/auth/AdminSignInPage";
import TermsConditions from "./components/admin/dashboard/pages/TermsAndCondition";
import Reports from "./components/admin/dashboard/pages/Reports";
import InsurancePolicy from "./components/dashboard/pages/InsuarancePolicy";
import { Checkout } from "./components/dashboard/pages/Checkout";
import Home from "./components/staticpages/Home";
import Services from "./components/staticpages/Services";
import Blogs from "./components/staticpages/Blogs";
import Knowus from "./components/staticpages/Knowus";
import Team from "./components/staticpages/Team";
import Stories from "./components/staticpages/Stories";
import AddReports from "./components/admin/dashboard/pages/AddReports";
import Settings from "./components/admin/dashboard/pages/Settings";
import { PublicLayout } from "./components/layouts/PublicLayout";






const AuthLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  return (
    <div>
      <Header/>
    <div className="min-h-screen bg-background">
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {children ?? <Outlet />}
        </motion.div>
      </AnimatePresence>
    </div>
    </div>
  );
};

function MainLayout() {
  const location = useLocation();
  return (
    <div className="min-h-screen bg-background">
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <UserDashboard />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function LandingLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <LandingPage />
    </div>
  );
}

// Public routes layout - accessible without authentication
function PublicRoutesLayout() {
  return <PublicLayout />;
}

function AdminHomeLayout() {
  const location = useLocation();
  return (
    <div className="min-h-screen bg-background">
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <AdminLandingPage />
        </motion.div>
      </AnimatePresence>
    </div>
  );

}





// Protect all routes except landing, signin, signup
function ProtectedRoute({ children }: { children: React.ReactElement }) {
  const { loading, userProfile } = useAuth();
  if (loading) return <span className="loader"></span>;
  if (!loading && !userProfile) {
    console.log("User not authenticated, redirecting to signin");
    console.log(userProfile);
    return <Navigate to="/signin" replace />;
  }
  return children;
}
function AdminProtectedRoute({ children }: { children: React.ReactElement }) {
  const { userProfile, loading } = useAuth();
  if (loading) return <span className="loader"></span>;

  if (!userProfile) {
    return <Navigate to="/adminsignin" replace />;
  }

  // Check if user is an admin
  const role = userProfile.role?.toUpperCase() || '';
  const isAdmin = role === 'ADMIN' ||
    role === 'ADMIN_LEVEL_1' ||
    role === 'ADMIN_LEVEL_2' ||
    role === 'ADMIN_LEVEL_3' ||
    role.startsWith('ADMIN_');

  if (!isAdmin) {
    // Non-admin users should be redirected to their dashboard
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}


export function AppRouter() {
  const { userProfile } = useAuth();
  const notifications: any[] = []; // Placeholder for notifications
  const dashboardData: string[] = []; // Placeholder for dashboard data

  const router = createBrowserRouter([
    // Landing page (homepage)
    {
      path: "/",
      element: <LandingLayout />,
      children: [
        { index: true }
      ]
    },

    // Public routes - accessible without authentication
    {
      path: "/",
      element: <PublicRoutesLayout />,
      children: [
        { path: "home", element: <Home /> },
        { path: "services", element: <Services /> },
        { path: "blog", element: <Blogs /> },
        { path: "knowus", element: <Knowus /> },
        { path: "team", element: <Team /> },
        { path: "stories", element: <Stories /> },
      ]
    },

    {
      path: "/signup",
      element: (
        <AuthLayout>
          <SignupForm />
        </AuthLayout>
      ),
    },
    {
      path: "/signin",
      element: (
        <AuthLayout>
          <SigninForm />
        </AuthLayout>
      ),
    },
    {
      path: "/dashboard",
      element: (
        <ProtectedRoute>
          <MainLayout />
        </ProtectedRoute>
      ),
      children: [
        { index: true, element: <Overview /> },
        { path: "profile", element: <ProfilePage /> },
        { path: "wallet", element: <WalletPage /> },
        { path: "loans", element: <Loans /> },
        { path: "market", element: <Market /> },
        { path: "orders", element: <Orders /> },
        { path: "products", element: <MyProducts /> },
        { path: "labour-requests", element: <LabourRequests /> },
        { path: "delivery-requests", element: <DeliveryRequests /> },
        { path: "loan-application", element: <LoanApplicationForm onClose={() => { }} /> },
        { path: "checkout", element: <Checkout /> },
      ],
    },
    {
      path: "/admin",
      element: <AdminLandingPage />
    },
    { path: "/testing", element: <AdminConsole adminLevel="super" /> },
    { path: "/adminsignin", element: <AdminSignInPage /> },
    {
      path: "/admindashboard",
      element: (
        <AdminProtectedRoute>
          <AdminDashboard notifications={notifications} />
        </AdminProtectedRoute>
      ),
      children: [
        { index: true, element: userProfile ? <Dashboard userProfile={userProfile} dashboardData={dashboardData} /> : <div>Loading...</div> },
        {
          path: "users", element: <Users />,
          children: [
            { path: "userprofile", element: <UserPrifleViewer /> },

          ]
        },
        {
          path: "loans", element: <LoanManagement adminLevel="super" />,
          children: [
            { path: "tracker", element: <LoanRepaymentTracker /> },
            { path: "viewer", element: <LoanViewer /> }
          ]
        },
        {
          path: "orders", element: <Orders />,
          children: [
            { path: "viewer", element: <OrderViewer /> }
          ]
        },
        {
          path: "wallets", element: <WalletManagement />,
          children: [
            { path: "viewer", element: <WalletViewer /> }
          ]
        },
        {
          path: "markets", element: <Markets />,
          children: [
            { path: "viewer", element: <MarketViewer /> }
          ]
        },
        { path: "partners", element: <Partners /> },
        {
          path: "investors", element: <Investors />,
          children: [
            { path: "viewer", element: <InvestorViewer /> }
          ]
        },
        { path: "addreport", element: <AddReports /> },
        { path: "settings", element: <Settings /> },
        { path: "finance", element: <Finance adminLevel="super" /> },
        { path: "procurement", element: <Procurements adminLevel="super" /> },
        { path: "farmers", element: <Farmers /> },
        { path: "adminconsole", element: <AdminConsole adminLevel="super" /> },
        { path: "subsidy-and-grants", element: <SubsidyAndGrants adminLevel="super" /> },
        { path: "terms-and-conditions", element: <TermsConditions /> },
        { path: "reports", element: <Reports /> },
        { path: "insurance-policy", element: <InsurancePolicy /> }


      ]
    },
    { path: "*", element: <Navigate to="/dashboard" /> },
  ]);
  return <RouterProvider router={router} />;
}