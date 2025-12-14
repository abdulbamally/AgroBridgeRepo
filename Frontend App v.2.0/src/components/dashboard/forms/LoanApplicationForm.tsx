import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { RadioGroup, RadioGroupItem } from "../../ui/radio-group";
import { Progress } from "../../ui/progress";
import { ArrowLeft, ArrowRight, X, Calculator } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { apiService, handleApiCall } from "@/lib/api";





const nigerianStates = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara",
  "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
  "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
];

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

interface LoanApplicationFormProps {
  user?: UserProfile;
  onClose: () => void;
}

interface LoanFormData {
  // Step 1: Basic Info
  loanPurpose: string;

   commission: string| '';
    monthlyPayment: number | '';
  farmingType: string;
  cropType?: string;
  livestockType?: string;
  amount: number;
  duration: string;
  estimatedCost: string,
  documentUrl: string,
  // Step 2: Farm Details

  farmDetails: {
    farmLocation: string;
    farmAreaName: string;
    farmVillage: string;
    farmName: string;
   
    farmSize?: string;
    ownershipStatus: string;
    expectedYield?: string; 
  };
  livestockDetails: {
    housingType: string;
    livestockQuantity: number;
    livestockLocation: string;
    livestockLga: string;
    livestockAreaAddress: string;
    expectedProfit?: string;

  };
  guarantorData: {
    firstName: string;
    surName: string;
    middleName: string;
    meansOfId: string;
  guarantorPhone: string;
  guarantorAddress: string;
  guarantorPlaceOfWork: string;
  
  };

  // Step 3: Guarantor
  
  // Step 4: Review
  agreeToTerms: boolean;
}

const initialFormData: LoanFormData = {
  loanPurpose: "",
  farmingType: "",
  amount: 0,
  duration: "",
  estimatedCost: "",
  documentUrl: "",
  monthlyPayment: "",
  commission: "",
  farmDetails: {
    farmLocation: "",
    farmAreaName: "",
    farmVillage: "",
    farmName: "",
    farmSize: "",
    ownershipStatus: "",
    expectedYield: "", 
  },
  livestockDetails: {
    housingType: "",
    livestockQuantity: 0,
    livestockLocation: "",
    livestockLga: "",
    livestockAreaAddress: ""
  },
  guarantorData: {
    firstName: "",
    surName: "",
    middleName: "",
    meansOfId: "",
    guarantorPhone: "",
    guarantorAddress: "",
    guarantorPlaceOfWork: "",
  },
  agreeToTerms: false,
};

const cropPurposes = ["Seeds", "Fertiliser", "Tractor Hire", "Farm Expenses", "Irrigation"];
const livestockTypes = [
 "CHICKENS",
"TURKEYS",
"DUCKS",
"GUINEA_FOWL",
"GOATS",
"CATTLE",
"SHEEP",
"PIGS",
"FISH",
"RAMS",
"OTHER_LIVESTOCK"
];
const durations = ["6 months", "12 months"];

export function LoanApplicationForm({ onClose }: LoanApplicationFormProps) {
  
  const [formData, setFormData] = useState<LoanFormData>(initialFormData);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<Response>();
  const [succes, setSuccess] = useState();
  const [submitError, setsubmitErro] = useState<string>();


  const navigate = useNavigate();
  const { token } = useAuth();

  const totalSteps = 4;

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
   const handleInputChangeF = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, farmDetails: { ...prev.farmDetails, [field]: value } }));
  };

   const handleInputChangeL = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, livestockDetails: { ...prev.livestockDetails, [field]: value } }));
  };

   const handleInputChangeG = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, guarantorData: { ...prev.guarantorData, [field]: value } }));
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
  const handleSubmit = async () => {
  // console.log("Submitting loan application", formData);
    handleApiCall( () => apiService.createLoanRequest(formData, token), data=> setResponse(data), error=> setsubmitErro(error) );
    if (!response?.ok) {
      // Handle error
      console.error("Failed to submit loan application");
      return;
    } else {
      navigate('/dashboard/loans')
    }
    // setIsSubmitting(true);
    // Mock submission
    console.log("Loan details", JSON.stringify(await response.json()));
  };

  const calculateTotalRepayment = () => {
    const principal = formData.amount || 0;
    return principal ;
  };
  const calculateCommission = () => {
    const com = (formData.amount * 0.05).toLocaleString()
    formData.commission = com
    return com
  }

  const calculateMonthlyPayment = () => {
    const total = calculateTotalRepayment();
    const months = parseInt(formData.duration) || 12;
    const monthRep = total / months;
    formData.monthlyPayment = monthRep
    return monthRep
  };

  const renderStep1 = () => (
    <div className="space-y-4">
      <div>
        <h3>Loan Information</h3>
        <p className="text-muted-foreground">Tell us about your loan requirements</p>
      </div>
      
      <div>
        <Label>Farming Type</Label>
        <RadioGroup
          value={formData.farmingType}
          onValueChange={(value) => handleInputChange("farmingType", value)}
          className="mt-2"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="CROP_FARMING" id="crops" />
            <Label htmlFor="crops">🌾 Crops</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="LIVESTOCK" id="livestock" />
            <Label htmlFor="livestock">🐄 Livestock</Label>
          </div>
        </RadioGroup>
      </div>

      {formData.farmingType === "CROP_FARMING" && (
        <div>
          <Label htmlFor="loanPurpose">Loan Purpose</Label>
          <Select value={formData.loanPurpose} onValueChange={(value) => handleInputChange("loanPurpose", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select purpose" />
            </SelectTrigger>
            <SelectContent>
              {cropPurposes.map((purpose) => (
                <SelectItem key={purpose} value={purpose.toLowerCase()}>{purpose}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {formData.farmingType === "LIVESTOCK" && (
        <div>
          <div>
          <Label htmlFor="livestockType">Livestock Type</Label>
          <Select value={formData.livestockType} onValueChange={(value) => handleInputChange("livestockType", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select livestock type" />
            </SelectTrigger>
            <SelectContent>
              {livestockTypes.map((type) => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          </div>
        </div>
      )}
   
    </div>
  );

  const renderStep2 = () => {
 
    return (
      <div className="space-y-4">
        <div>
          <h3>Farm Details</h3>
          <p className="text-muted-foreground">Provide details about your farming operation</p>
        </div>

      {formData.farmingType === "CROP_FARMING" && (
        <>
           <div>
                <Label htmlFor="state">Farm location</Label>
                <Select value={formData.farmDetails.farmLocation} onValueChange={(value) => handleInputChangeF("farmLocation", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select farm state" />
                  </SelectTrigger>
                <SelectContent>
                    {nigerianStates.map((state) => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
             <div>
            <Label htmlFor="farmLga">Farm LGA</Label>
            <Input
              id="farmLga"
              
              placeholder="Enter farm LGA"
              value={formData.farmDetails.farmAreaName}
              onChange={(e) => handleInputChangeF("farmAreaName", e.target.value)}
              required
            />
          </div>
              <div>
            <Label htmlFor="farmVillage">Farm Village</Label>
            <Input
              id="farmVillage"
              type="text"
              placeholder="Enter farm village"
              value={formData.farmDetails.farmVillage}
              onChange={(e) => handleInputChangeF("farmVillage", e.target.value)}

            />
          </div>
          <div>
            <Label htmlFor="farmName">Farm name</Label>
            <Input
              id="farmName"
              type="text"
              placeholder="Enter farm size"
              value={formData.farmDetails.farmName}
              onChange={(e) => handleInputChangeF("farmName", e.target.value)}

            />
          </div>
          <div>
            <Label htmlFor="farmSize">Farm Size (hectares)</Label>
            <Input
              id="farmSize"
              type="number"
              placeholder="Enter farm size"
              value={formData.farmDetails.farmSize}
              onChange={(e) => handleInputChangeF("farmSize", Number(e.target.value))}
              required
            />
          </div>
           <div>
            <Label htmlFor="ownerShipStatus">Ownership Status</Label>
            <Select value={formData.farmDetails.ownershipStatus} onValueChange={(value) => handleInputChangeF("ownershipStatus", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Ownership Status" />
                  </SelectTrigger>
                <SelectContent>
                    
                      <SelectItem value='OWNED'>OWNED</SelectItem>
                      <SelectItem value='RENTED'>RENTED</SelectItem>
                      <SelectItem value='LEASED'>LEASED</SelectItem>
                      <SelectItem value='FAMILY'>FAMILY</SelectItem>
                      <SelectItem value='COMMUNITY'>COMMUNITY</SelectItem>
                   
                  </SelectContent>
                </Select>
           
          </div>
          <div>
            <Label htmlFor="expectedYield">Expected Yield (tons)</Label>
            <Input
              id="expectedYield"
              type="number"
              placeholder="Enter expected yield"
              value={formData.farmDetails.expectedYield}
              onChange={(e) => handleInputChangeF("expectedYield", Number(e.target.value))}
              required
            />
          </div>
          <div>
            <Label htmlFor="estimatedCost">Estimated Cost (₦)</Label>
            <Input
              id="estimatedCost"
              type="number"
              placeholder="Enter estimated cost"
              value={formData.estimatedCost}
              onChange={(e) => handleInputChange("estimatedCost", Number(e.target.value))}
              required
            />
          </div>
          <div>
            <Label htmlFor="amount">Loan Amount (₦)</Label>
            <Input
              id="amount"
              type="number"
              placeholder="Enter amount"
              value={formData.amount}
              onChange={(e) => handleInputChange("amount", Number(e.target.value))}
              required
            />
          </div>
        

      <div>
        <Label htmlFor="duration">Repayment Duration (Months)</Label>
        <Select value={formData.duration} onValueChange={(value) => handleInputChange("duration", value)}>
          <SelectTrigger>
            <SelectValue placeholder="Select duration" />
          </SelectTrigger>
          <SelectContent>
            {durations.map((duration) => (
              <SelectItem key={duration} value={duration.split(" ")[0]}>{duration}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
        </>
      )}

      {formData.farmingType === "LIVESTOCK" && (
        <div>
          <div>
          <Label htmlFor="livestockQuantity">Number of Animals</Label>
          <Input
            id="livestockQuantity"
            type="number"
            placeholder="Enter livestock quantity"
            value={formData.livestockDetails?.livestockQuantity}
            onChange={(e) => handleInputChangeL("livestockQuantity", Number(e.target.value))}
            required
          />
          </div>
          <div>
                <Label htmlFor="state">State</Label>
                <Select value={formData.livestockDetails?.livestockLocation} onValueChange={(value) => handleInputChangeL("livestockLocation", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                <SelectContent>
                    {nigerianStates.map((state) => (
                      <SelectItem key={state} value={state}>{state}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
          <Label htmlFor="lga"> LGA</Label>
          <Input
            id="lga"
            type="text"
            placeholder="LGA"
            value={formData.livestockDetails?.livestockLga}
            onChange={(e) => handleInputChangeL("livestockLga", e.target.value)}
            required
          />
          </div>
          <div>
          <Label htmlFor="village">Address </Label>
          <Input
            id="village"
            type="textarea"
            placeholder="Address"
            value={formData.livestockDetails.livestockAreaAddress}
            onChange={(e) => handleInputChangeL("livestockAreaAddress", e.target.value)}
            required
          />
        </div>
        <div>
        <Label htmlFor="housingType">Housing Type</Label>
        <Input
          id="housingType"
          type="text"
          placeholder="Housing type"
          value={formData.livestockDetails?.housingType}
          onChange={(e) => handleInputChangeL("housingType", e.target.value)}
          required
        />
      </div>
        <div>
            <Label htmlFor="ownerShipStatus">Ownership Status</Label>
            <Select value={formData.farmDetails.ownershipStatus} onValueChange={(value) => handleInputChangeF("ownershipStatus", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Ownership Status" />
                  </SelectTrigger>
                <SelectContent>
                    
                      <SelectItem value='OWNED'>OWNED</SelectItem>
                      <SelectItem value='RENTED'>RENTED</SelectItem>
                      <SelectItem value='LEASED'>LEASED</SelectItem>
                      <SelectItem value='FAMILY'>FAMILY</SelectItem>
                      <SelectItem value='COMMUNITY'>COMMUNITY</SelectItem>
                   
                  </SelectContent>
                </Select>
           
          </div>
       <div>
            <Label htmlFor="estimatedCost">Estimated Cost (₦)</Label>
            <Input
              id="estimatedCost"
              type="number"
              placeholder="Enter estimated cost"
              value={formData.estimatedCost}
              onChange={(e) => handleInputChange("estimatedCost",Number(e.target.value))}
              required
            />
          </div>
           <div>
            <Label htmlFor="expectedProfit">Expected Profit (₦)</Label>
            <Input
              id="expectedProfit"
              type="number"
              placeholder="Enter expected profit"
              value={formData.livestockDetails.expectedProfit}
              onChange={(e) => handleInputChangeF("expectedProfit", Number(e.target.value))}
              required
            />
          </div>
      <div>
        <Label htmlFor="amount">Loan Amount (₦)</Label>
        <Input
          id="amount"
          type="number"
          placeholder="Enter amount"
          value={formData.amount}
          onChange={(e) => handleInputChange("amount", Number(e.target.value))}
          required
        />
      </div>

      <div>
        <Label htmlFor="duration">Repayment Duration</Label>
        <Select value={formData.duration} onValueChange={(value) => handleInputChange("duration", value)}>
          <SelectTrigger>
            <SelectValue placeholder="Select duration" />
          </SelectTrigger>
          <SelectContent>
            {durations.map((duration) => (
              <SelectItem key={duration} value={duration.split(" ")[0]}>{duration}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
        </div>
        
      )}

     
           
    </div>
  );
};

  const renderStep3 = () => (
    <div className="space-y-4">
      <div>
        <h3>Guarantor Details</h3>
        <p className="text-muted-foreground">Provide information about your guarantor</p>
      </div>

      <div className="flex gap-1 w-full">
        <div>
          <Label htmlFor="firstName">First Name</Label>
        <Input
          id="firstName"
          placeholder="Enter guarantor's first name"
          value={formData.guarantorData.firstName}
          onChange={(e) => handleInputChangeG("firstName", e.target.value)}
          required
        />
        </div>
        <div>
          <Label htmlFor="middleName">middle Name</Label>
        <Input
          id="middleName"
          placeholder="Enter guarantor's middle name"
          value={formData.guarantorData.middleName}
          onChange={(e) => handleInputChangeG("middleName", e.target.value)}
          required
        />
        </div>
      </div>

      <div>
        <Label htmlFor="">SurName</Label>
        <Input
          id="surName"
          placeholder="Enter guarantor's  Surname"
          value={formData.guarantorData.surName}
          onChange={(e) => handleInputChangeG("surName", e.target.value)}
          required
        />
      </div>

      <div>
        <Label htmlFor="guarantorPhone">Guarantor Phone Number</Label>
        <Input
          id="guarantorPhone"
          placeholder="Enter phone number"
          value={formData.guarantorData.guarantorPhone}
          onChange={(e) => handleInputChangeG("guarantorPhone", e.target.value)}
          required
        />
      </div>

      <div>
        <Label htmlFor="guarantorAddress">Guarantor Address</Label>
        <Input
          id="guarantorAddress"
          type="textarea"
          placeholder="Enter guarantor's address"
          value={formData.guarantorData.guarantorAddress}
          onChange={(e) => handleInputChangeG("guarantorAddress", e.target.value)}
          required
        />
      </div>

   <div>
        <Label htmlFor="guarantorPlaceOfWork">guarantor Place Of Work</Label>
        <Input
          id="guarantorPlaceOfWork"
          placeholder="Enter guarantor's address"
          value={formData.guarantorData.guarantorPlaceOfWork}
          onChange={(e) => handleInputChangeG("guarantorPlaceOfWork", e.target.value)}
          required
        />
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-4">
      <div>
        <h3>Loan Summary</h3>
        <p className="text-muted-foreground">Review your loan application details</p>
      </div>

      <div className="bg-muted p-4 rounded-lg space-y-3">
        <div className="flex justify-between">
          <span>Loan Amount:</span>
          <span className="font-medium">₦{formData.amount.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Commission (5%):</span>
          <span className="font-medium">₦{calculateCommission()}</span>
        </div>
         <div className="flex justify-between">
          <span>Amount Receivable:</span>
          <span className="font-medium">₦{(formData.amount - (formData.amount * 0.05)).toLocaleString()}</span>
        </div>
        <div className="flex justify-between border-t pt-2">
          <span className="font-medium">Total Repayment:</span>
          <span className="font-bold text-primary">₦{calculateTotalRepayment().toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span>Duration:</span>
          <span className="font-medium">{formData.duration} months</span>
        </div>
        <div className="flex justify-between">
          <span>Monthly Payment:</span>
          <span className="font-bold text-primary">₦{calculateMonthlyPayment().toLocaleString()}</span>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <p><strong>Farming Type:</strong> {formData.farmingType}</p>
        <p><strong>Purpose:</strong> {formData.loanPurpose || formData.livestockType}</p>
        <p><strong>Farm Location:</strong> {formData.farmDetails.farmLocation}</p>
        <p><strong>Guarantor:</strong> `${formData.guarantorData.firstName} ${formData.guarantorData.middleName} ${formData.guarantorData.surName}`</p>
      </div>

      <div className="border-t pt-4">
        <div className="flex items-start space-x-2">
          <input
            type="checkbox"
            id="agreeToTerms"
            checked={formData.agreeToTerms}
            onChange={(e) => handleInputChange("agreeToTerms", e.target.checked)}
            className="mt-1"
          />
          <label htmlFor="agreeToTerms" className="text-sm">
            I agree to the terms and conditions of this loan. I understand that this is an interest-free loan with a 5% processing fee that will be deducted from the disbursed amount.
          </label>
        </div>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      default:
        return renderStep1();
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.farmingType &&
               (formData.farmingType === "CROP_FARMING" ? formData.loanPurpose : formData.livestockType);
      case 2:
        if (formData.farmingType === "CROP_FARMING") {
        return formData.farmDetails.farmLocation &&
               formData.farmDetails.farmSize &&
               formData.farmDetails.expectedYield;
      } else if (formData.farmingType === "LIVESTOCK") {
        return formData.livestockDetails?.livestockQuantity &&
               formData.livestockDetails?.livestockLocation &&
               formData.livestockDetails?.livestockLga &&
               formData.livestockDetails?.livestockAreaAddress &&
               formData.livestockDetails?.housingType;
      }
      return false;
      case 3:
        return formData.guarantorData.firstName && formData.guarantorData.surName  && formData.guarantorData.guarantorPhone && formData.guarantorData.guarantorAddress && formData.guarantorData.guarantorPlaceOfWork;
      case 4:
        return formData.agreeToTerms;
      default:
        return false;
    }
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Loan Application</CardTitle>
              <CardDescription>
                Apply for agricultural financing - Step {currentStep} of {totalSteps}
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <Progress value={(currentStep / totalSteps) * 100} className="mt-2" />
        </CardHeader>
        
        <CardContent className="space-y-6">
          {renderCurrentStep()}
          
          <div className="flex justify-between space-x-4">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </Button>
            
            {currentStep === totalSteps ? (
              <div>
                <Button
                onClick={handleSubmit}
                disabled={!canProceed() || isSubmitting}
                className="flex items-center space-x-2"
              >
                <Calculator className="w-4 h-4" />
                <span>{isSubmitting ? "Submitting..." : "Submit Application"}</span>
              </Button>
              <div>
                {submitError}
              </div>
              </div>
            ) : (
              <Button
                onClick={handleNext}
                disabled={!canProceed()}
                className="flex items-center space-x-2"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
