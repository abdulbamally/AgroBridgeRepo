import { useState } from "react";
import { AdminHomePage } from "./AdminLandingPage";
import { AdminDashboard } from "./AdminDashboardLayOut";

export function AdminRouter() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState("overview");

  const handleSignIn = () => {
    setIsSignedIn(true);
  };

  const handleLogout = () => {
    setIsSignedIn(false);
    setCurrentPage("overview");
  };

  const handleNavigate = (page: string) => {
    setCurrentPage(page);
  };

  if (!isSignedIn) {
    return <AdminHomePage />;
  }

  return (
    <AdminDashboard 
      currentPage={currentPage}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      {/* Router outlet content based on currentPage */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold mb-4 capitalize">
            {currentPage.replace('-', ' ')}
          </h2>
          {/* Your page components would go here */}
        </div>
      </div>
    </AdminDashboard>
  );
}
