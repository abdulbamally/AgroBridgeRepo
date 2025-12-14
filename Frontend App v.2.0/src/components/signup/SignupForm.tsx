/// <reference types="vite/client" />
// src/components/signup/SignupForm.tsx

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Progress } from "../ui/progress";
import { ArrowLeft, ArrowRight, Loader2, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiService } from "@/lib/api";

// --- Constants ---
const accountTypes = [
  {
    value: "FARMER",
    label: "Farmer",
    icon: "🌾",
    description: "Grow and sell your produce",
    gradient: "from-green-500 to-emerald-600"
  },
  {
    value: "CUSTOMER",
    label: "Customer",
    icon: "🛒",
    description: "Buy fresh agricultural products",
    gradient: "from-purple-500 to-violet-600"
  },
  {
    value: "SUPPLIER",
    label: "Supplier",
    icon: "🚚",
    description: "Supply farming materials",
    gradient: "from-green-400 to-teal-600"
  },
  {
    value: "DELIVERY_PARTNER",
    label: "Delivery Agent",
    icon: "🚴",
    description: "Deliver products to customers",
    gradient: "from-purple-400 to-fuchsia-600"
  },
];

const nigerianStates = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara",
  "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
  "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
];

// --- Form Data Types ---
export interface FormData {
  accountType: string;
  farmingType?: string;
  firstName?: string;
  middleName?: string;
  surName?: string;
  email?: string;
  password?: string;
  mobileNumber?: string;
  state?: string;
  lga?: string;
  gender?: string;
}

const initialFormData: FormData = {
  accountType: "",
  farmingType: "",
  firstName: "",
  middleName: "",
  surName: "",
  email: "",
  password: "",
  mobileNumber: "",
  state: "",
  lga: "",
  gender: "",
};

// --- The Main Component ---
const SignupForm: React.FC = () => {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [totalSteps, setTotalSteps] = useState(2);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [retypePassword, setRetypePassword] = useState("");
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [hoveredAccount, setHoveredAccount] = useState<string | null>(null);

  // Password strength calculation
  useEffect(() => {
    const pwd = formData.password || "";
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    setPasswordStrength(score);
  }, [formData.password]);

  // Calculate total steps based on account type
  useEffect(() => {
    switch (formData.accountType) {
      case "FARMER":
        setTotalSteps(3);
        break;
      case "CUSTOMER":
      case "SUPPLIER":
      case "DELIVERY_PARTNER":
        setTotalSteps(2);
        break;
      default:
        setTotalSteps(2);
    }
  }, [formData.accountType]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const { signInWithToken } = useAuth();

  const handleSubmit = async () => {
    setIsLoading(true);
    setError("");

    try {
      // Build payload
      const payload: any = {
        accountType: formData.accountType,
        firstName: formData.firstName,
        surName: formData.surName,
        email: formData.email,
        password: formData.password,
        mobileNumber: formData.mobileNumber,
        state: formData.state,
        lga: formData.lga,
      };

      if (formData.middleName) payload.middleName = formData.middleName;
      if (formData.gender) payload.gender = formData.gender;
      if (formData.farmingType) payload.farmingType = formData.farmingType;

      const res = await fetch(import.meta.env.VITE_SIGNUP_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let msg = "Registration failed";
        try {
          const errData = await res.json();
          msg = errData.message || errData.error || JSON.stringify(errData);
        } catch {
          msg = res.statusText || msg;
        }
        throw new Error(msg);
      }

      const data = await res.json();
      if (data.customToken && typeof signInWithToken === "function") {
        await signInWithToken(data.customToken);
      }

      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Account Selection Step
  const renderAccountTypeStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-purple-600 bg-clip-text text-transparent">
          Choose Your Account Type
        </h2>
        <p className="text-muted-foreground">Select how you'll be using Agro-Bridge</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {accountTypes.map((type) => {
          const isSelected = formData.accountType === type.value;
          const isHovered = hoveredAccount === type.value;

          return (
            <motion.button
              key={type.value}
              type="button"
              onClick={() => handleInputChange("accountType", type.value)}
              onMouseEnter={() => setHoveredAccount(type.value)}
              onMouseLeave={() => setHoveredAccount(null)}
              className={`relative p-1 rounded-2xl border-2 transition-all duration-300 overflow-hidden group ${isSelected
                ? "border-transparent bg-gradient-to-br " + type.gradient + " shadow-2xl scale-105"
                : " border-gray-200 dark:border-gray-700 bg-gray-900 dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {/* Animated background gradient */}
              <motion.div
                className={`absolute inset-0 bg-gradient-to-br ${type.gradient} opacity-0 transition-opacity duration-300 ${isHovered && !isSelected ? "opacity-10" : ""
                  } ${isSelected ? "opacity-100" : ""}`}
                animate={{
                  scale: isHovered || isSelected ? 1.1 : 1,
                }}
                transition={{ duration: 0.3 }}
              />

              {/* Content */}
              <div className="relative z-10 p-4 flex flex-col rounded-xl bg-gray-900 items-center  text-center space-y-3">
                <motion.div
                  className={`text-5xl mb-2 ${isSelected ? "scale-110" : ""}`}
                  animate={{
                    scale: isSelected ? 1.1 : 1,
                    rotate: isHovered ? [0, -10, 10, -10, 0] : 0
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {type.icon}
                </motion.div>

                <h3 className={`text-xl font-semibold ${isSelected ? "text-white" : "text-gray-400 "
                  }`}>
                  {type.label}
                </h3>

                <p className={`text-sm ${isSelected ? "text-white/90" : "text-gray-600 dark:text-gray-400"
                  }`}>
                  {type.description}
                </p>

                {/* Check icon when selected */}
                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg"
                    >
                      <Check className="w-5 h-5 text-green-600" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );

  // Farming Type Selection Step (for Farmers only)
  const renderFarmingTypeStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
          What Do You Farm?
        </h2>
        <p className="text-muted-foreground">Select your farming specialization</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { value: "CROPS", label: "Crops", icon: "🌾", gradient: "from-green-500 to-emerald-600" },
          { value: "LIVESTOCK", label: "Livestock", icon: "🐄", gradient: "from-green-400 to-teal-600" }
        ].map((type) => {
          const isSelected = formData.farmingType === type.value;
          const isHovered = hoveredAccount === type.value;

          return (
            <motion.button
              key={type.value}
              type="button"
              onClick={() => handleInputChange("farmingType", type.value)}
              onMouseEnter={() => setHoveredAccount(type.value)}
              onMouseLeave={() => setHoveredAccount(null)}
              className={`relative p-8 rounded-2xl border-2 transition-all duration-300 overflow-hidden ${isSelected
                ? "border-transparent bg-gradient-to-br " + type.gradient + " shadow-2xl scale-105"
                : "border-gray-200 dark:border-gray-700 bg-gray-900 dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <motion.div
                className={`absolute inset-0 bg-gradient-to-br ${type.gradient} opacity-0 transition-opacity duration-300 ${isHovered && !isSelected ? "opacity-10" : ""
                  } ${isSelected ? "opacity-100" : ""}`}
                animate={{
                  scale: isHovered || isSelected ? 1.1 : 1,
                }}
                transition={{ duration: 0.3 }}
              />

              <div className="relative z-10 flex flex-col items-center text-center space-y-3">
                <motion.div
                  className={`text-6xl mb-2 ${isSelected ? "scale-110" : ""}`}
                  animate={{
                    scale: isSelected ? 1.1 : 1,
                    rotate: isHovered ? [0, -10, 10, -10, 0] : 0
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {type.icon}
                </motion.div>

                <h3 className={`text-2xl font-semibold ${isSelected ? "text-white" : "text-gray-900 dark:text-white"
                  }`}>
                  {type.label}
                </h3>

                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg"
                    >
                      <Check className="w-5 h-5 text-green-600" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );

  // Personal Information Step
  const renderPersonalInfoStep = () => {
    const passwordMatch = formData.password === retypePassword;
    const strengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
    const strengthColors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-blue-500", "bg-green-500"];

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
        className="space-y-5"
      >
        <div className="text-center space-y-2 mb-6">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-purple-600 bg-clip-text text-transparent">
            Personal Information
          </h2>
          <p className="text-muted-foreground">Tell us about yourself</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName" className="text-sm text-white font-medium">
              First Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="firstName"
              value={formData.firstName}
              onChange={(e) => handleInputChange("firstName", e.target.value)}
              className="h-11"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="middleName" className="text-sm text-white font-medium">
              Middle Name
            </Label>
            <Input
              id="middleName"
              value={formData.middleName}
              onChange={(e) => handleInputChange("middleName", e.target.value)}
              className="h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="surname" className="text-sm text-white font-medium">
            Surname <span className="text-red-500">*</span>
          </Label>
          <Input
            id="surname"
            value={formData.surName}
            onChange={(e) => handleInputChange("surName", e.target.value)}
            className="h-11"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm text-white font-medium">
            Email <span className="text-red-500">*</span>
          </Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            className="h-11"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="mobileNumber" className="text-sm text-white font-medium">
            Mobile Number <span className="text-red-500">*</span>
          </Label>
          <Input
            id="mobileNumber"
            value={formData.mobileNumber}
            onChange={(e) => handleInputChange("mobileNumber", e.target.value)}
            className="h-11"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="gender" className="text-sm text-white font-medium">
            Gender
          </Label>
          <Select value={formData.gender} onValueChange={(value) => handleInputChange("gender", value)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="state" className="text-sm text-white font-medium">
              State <span className="text-red-500">*</span>
            </Label>
            <Select value={formData.state} onValueChange={(value) => handleInputChange("state", value)}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Select state" />
              </SelectTrigger>
              <SelectContent>
                {nigerianStates.map((state) => (
                  <SelectItem key={state} value={state}>{state}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="lga" className="text-sm text-white font-medium">
              Local Government Area <span className="text-red-500">*</span>
            </Label>
            <Input
              id="lga"
              value={formData.lga}
              onChange={(e) => handleInputChange("lga", e.target.value)}
              className="h-11"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm text-white font-medium">
            Password <span className="text-red-500">*</span>
          </Label>
          <Input
            id="password"
            type="password"
            value={formData.password}
            onChange={(e) => handleInputChange("password", e.target.value)}
            className="h-11"
            required
          />
          {formData.password && (
            <div className="space-y-1">
              <div className="flex gap-1 h-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <motion.div
                    key={i}
                    className={`flex-1 rounded-full ${i < passwordStrength ? strengthColors[passwordStrength - 1] : "bg-gray-200 dark:bg-gray-700"
                      }`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: i < passwordStrength ? 1 : 0 }}
                    transition={{ duration: 0.3 }}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Strength: {strengthLabels[passwordStrength - 1] || "Very Weak"}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="retypePassword" className="text-sm text-white font-medium">
            Confirm Password <span className="text-red-500">*</span>
          </Label>
          <Input
            id="retypePassword"
            type="password"
            value={retypePassword}
            onChange={(e) => setRetypePassword(e.target.value)}
            className="h-11"
            required
          />
          {retypePassword && !passwordMatch && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-red-500"
            >
              Passwords do not match
            </motion.p>
          )}
        </div>
      </motion.div>
    );
  };

  const renderCurrentStep = () => {
    switch (formData.accountType) {
      case "FARMER":
        if (currentStep === 1) return renderAccountTypeStep();
        if (currentStep === 2) return renderFarmingTypeStep();
        if (currentStep === 3) return renderPersonalInfoStep();
        break;
      case "CUSTOMER":
      case "SUPPLIER":
      case "DELIVERY_PARTNER":
        if (currentStep === 1) return renderAccountTypeStep();
        if (currentStep === 2) return renderPersonalInfoStep();
        break;
      default:
        return renderAccountTypeStep();
    }
    return null;
  };

  const canProceed = () => {
    if (currentStep === 1) return !!formData.accountType;
    if (currentStep === 2 && formData.accountType === "FARMER") return !!formData.farmingType;
    if (currentStep === totalSteps) {
      if (!formData.firstName || !formData.surName || !formData.email || !formData.password || !formData.mobileNumber || !formData.state || !formData.lga) return false;
      if (formData.password !== retypePassword) return false;
      if (passwordStrength < 3) return false;
    }
    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4">
    
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-2xl bg-gray-900 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 p-6 sm:p-8 md:p-10"
      >
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-lg">AB</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-purple-600 bg-clip-text text-transparent">
                  Agro-Bridge
                </h1>
                <p className="text-sm text-muted-foreground">Create your account</p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>Step {currentStep} of {totalSteps}</span>
              <span>{Math.round((currentStep / totalSteps) * 100)}%</span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-green-500 to-purple-600 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${(currentStep / totalSteps) * 100}%` }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <AnimatePresence mode="wait">
          <div key={currentStep} className="min-h-[400px] bg-gray-950 p-5 rounded-lg">
            {renderCurrentStep()}
          </div>
        </AnimatePresence>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"
          >
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </motion.div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1 || isLoading}
            className="flex items-center space-x-2 px-6 h-11"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </Button>

          {currentStep < totalSteps ? (
            <Button
              onClick={handleNext}
              disabled={!canProceed() || isLoading}
              className="flex items-center space-x-2 px-8 h-11 bg-gradient-to-r from-green-500 to-purple-600 hover:from-green-600 hover:to-purple-700 text-white shadow-lg"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!canProceed() || isLoading}
              className="flex items-center space-x-2 px-8 h-11 bg-gradient-to-r from-green-500 to-purple-600 hover:from-green-600 hover:to-purple-700 text-white shadow-lg"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isLoading ? "Creating Account..." : "Sign Up"}</span>
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default SignupForm;