import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { useNavigate } from "react-router-dom";
import { Users, Truck, Package, Briefcase, UserCheck, Building } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// Removed onNavigate prop

export function LandingPage() {
    
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState();

  const Home = () => {
    
    return <Home/>
  }
  const Services = () => {

    return <Services/>

  }
  const Blog = () => {

    return <Blog/>

  }
  const KnowUs = () => {

    return <KnowUs/>

  }
  const Team = () => {

    return <Team/>

  }
  const Stories = () => {

    return <Stories/>

  }
  



  const userTypes = [
    {
      icon: Users,
      title: "Farmers",
      description: "Connect with agricultural producers and growers",
      color: "text-green-600"
    },
    {
      icon: Package,
      title: "Customers",
      description: "Source quality agricultural products directly",
      color: "text-blue-600"
    },
    {
      icon: Truck,
      title: "Suppliers",
      description: "Provide seeds, fertilizers, and equipment",
      color: "text-orange-600"
    },
    {
      icon: Truck,
      title: "Delivery Agents",
      description: "Handle logistics and transportation",
      color: "text-purple-600"
    },
    {
      icon: UserCheck,
      title: "Labour Workers",
      description: "Find agricultural work opportunities",
      color: "text-red-600"
    },
    {
      icon: Building,
      title: "Business Entities",
      description: "Corporate partnerships and investments",
      color: "text-indigo-600"
    }
  ];

  return (
   <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      
      className="space-y-6"
    >
<div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Section */}
        <div className="mb-8 text-center">
          <h2 className="text-3xl text-white font-bold text-foreground mb-2">
            Welcome to Agro-Bridge
          </h2>
          <p className="text-muted-foreground text-lg mb-6">
            Connecting the entire agricultural ecosystem under one platform
          </p>
          
          <div className="flex justify-center space-x-4">
            <Button 
              onClick={() => navigate("/signup")}
              size="lg"
              className="px-8"
            >
              Get Started
            </Button>
            <Button 
              onClick={() => navigate("/signin")}
              variant="outline"
              size="lg"
              className="px-8"
            >
              Sign In
            </Button>
          </div>
        </div>

        {/* User Types Grid */}
     
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {userTypes.map((userType, index) => {
            const IconComponent = userType.icon;
          
            return (

                  <motion.div
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3, delay:0.3 }}
                  
                >
                  <Card key={index} className="hover:shadow-lg transition-shadow cursor-pointer">
                            <CardHeader className="pb-3">
                              <div className="flex items-center space-x-3">
                                <div className="p-2 bg-muted rounded-lg">
                                  <IconComponent className={`w-6 h-6 ${userType.color}`} />
                                </div>
                                <CardTitle className="text-lg">{userType.title}</CardTitle>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <CardDescription className="text-sm">
                                {userType.description}
                              </CardDescription>
                            </CardContent>
                          </Card>
                </motion.div>
             
            );
          })}
        </div>
       

        {/* Stats Section */}
           <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, delay:0.6 }}
      
      className="space-y-6"
    >
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className=" border h-[200px] p-10 w-[200px] rounded-[50%]">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-green-600">25,000+</CardTitle>
              <CardDescription>Active Users</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-blue-600">500+</CardTitle>
              <CardDescription>Successful Transactions</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-orange-600">50+</CardTitle>
              <CardDescription>Partner Organizations</CardDescription>
            </CardHeader>
          </Card>
        </div>
    </motion.div>
        
      </div>
    </div>
    </motion.div>
   
   
  );
}