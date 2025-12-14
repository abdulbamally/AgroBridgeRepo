import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Separator } from '../../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Shield, CheckCircle, AlertTriangle, FileText, Users, DollarSign } from 'lucide-react';

interface InsurancePolicy {
  id: string;
  type: 'crop' | 'livestock' | 'equipment' | 'liability' | 'weather';
  name: string;
  coverage: string;
  premium: number;
  maxClaim: number;
  deductible: number;
  validityPeriod: string;
  eligibilityCriteria: string[];
  claimProcess: string[];
  exclusions: string[];
  isHalal: boolean;
}

interface InsuranceClaim {
  id: string;
  policyType: string;
  farmerName: string;
  claimAmount: number;
  dateSubmitted: string;
  status: 'pending' | 'approved' | 'rejected' | 'under_review';
  description: string;
}

const mockPolicies: InsurancePolicy[] = [
  {
    id: 'POL001',
    type: 'crop',
    name: 'Crop Protection Insurance',
    coverage: 'Protection against crop loss due to natural disasters, pests, and diseases',
    premium: 120,
    maxClaim: 10000,
    deductible: 500,
    validityPeriod: '12 months',
    eligibilityCriteria: [
      'Registered farmer with valid documentation',
      'Farm size between 1-50 acres',
      'Clean farming history for past 2 years',
      'Compliance with sustainable farming practices'
    ],
    claimProcess: [
      'Report incident within 48 hours',
      'Submit claim form with supporting documents',
      'Field assessment by certified inspector',
      'Review and approval by insurance committee',
      'Compensation disbursement within 30 days'
    ],
    exclusions: [
      'War and terrorism',
      'Nuclear contamination',
      'Willful negligence or misconduct',
      'Crops not listed in policy schedule'
    ],
    isHalal: true
  },
  {
    id: 'POL002',
    type: 'livestock',
    name: 'Livestock Health Insurance',
    coverage: 'Comprehensive health coverage for cattle, goats, sheep, and poultry',
    premium: 200,
    maxClaim: 15000,
    deductible: 750,
    validityPeriod: '12 months',
    eligibilityCriteria: [
      'Valid livestock registration certificates',
      'Regular veterinary health checkups',
      'Proper vaccination records',
      'Adequate shelter and feeding facilities'
    ],
    claimProcess: [
      'Immediate notification of livestock incident',
      'Veterinary certificate required',
      'Submit claim within 72 hours',
      'Physical verification by livestock expert',
      'Settlement within 21 days of approval'
    ],
    exclusions: [
      'Pre-existing health conditions',
      'Contagious diseases without proper vaccination',
      'Improper handling or care',
      'Animals over specified age limits'
    ],
    isHalal: true
  },
  {
    id: 'POL003',
    type: 'weather',
    name: 'Weather Risk Protection',
    coverage: 'Protection against adverse weather conditions including drought, floods, and hail',
    premium: 150,
    maxClaim: 12000,
    deductible: 600,
    validityPeriod: '12 months',
    eligibilityCriteria: [
      'Farm located in coverage area',
      'Weather monitoring station within 10km radius',
      'Minimum 2 years of farming experience',
      'Adoption of climate-smart practices'
    ],
    claimProcess: [
      'Automatic trigger based on weather data',
      'No claim forms required for parametric triggers',
      'Field verification for index-based claims',
      'Quick settlement within 15 days',
      'Direct transfer to farmer wallet'
    ],
    exclusions: [
      'Normal seasonal variations',
      'Gradual environmental changes',
      'Human-induced weather modifications',
      'Areas outside meteorological coverage'
    ],
    isHalal: true
  },
  {
    id: 'POL004',
    type: 'equipment',
    name: 'Farm Equipment Insurance',
    coverage: 'Protection for tractors, harvesters, irrigation systems, and other farm machinery',
    premium: 300,
    maxClaim: 25000,
    deductible: 1000,
    validityPeriod: '12 months',
    eligibilityCriteria: [
      'Equipment purchase receipts and registration',
      'Regular maintenance records',
      'Proper storage facilities',
      'Operator training certificates'
    ],
    claimProcess: [
      'Report equipment damage or theft immediately',
      'Police report for theft cases',
      'Technical assessment by qualified engineer',
      'Repair estimates from authorized dealers',
      'Settlement or repair authorization'
    ],
    exclusions: [
      'Normal wear and tear',
      'Mechanical breakdown due to poor maintenance',
      'Equipment modifications without approval',
      'Use beyond manufacturer specifications'
    ],
    isHalal: true
  }
];

const mockClaims: InsuranceClaim[] = [
  {
    id: 'CLM001',
    policyType: 'Crop Protection',
    farmerName: 'John Doe',
    claimAmount: 3500,
    dateSubmitted: '2024-03-05',
    status: 'approved',
    description: 'Crop damage due to unexpected hailstorm affecting 2 acres of maize'
  },
  {
    id: 'CLM002',
    policyType: 'Livestock Health',
    farmerName: 'Mary Smith',
    claimAmount: 2800,
    dateSubmitted: '2024-03-08',
    status: 'under_review',
    description: 'Cattle illness affecting 5 head of cattle, veterinary treatment required'
  },
  {
    id: 'CLM003',
    policyType: 'Weather Risk',
    farmerName: 'David Wilson',
    claimAmount: 4200,
    dateSubmitted: '2024-03-10',
    status: 'pending',
    description: 'Drought conditions exceeding 60 days affecting entire farm production'
  }
];

 function InsurancePolicy() {
  const [selectedPolicy, setSelectedPolicy] = useState<InsurancePolicy | null>(null);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'approved': return 'default';
      case 'pending': return 'secondary';
      case 'under_review': return 'outline';
      case 'rejected': return 'destructive';
      default: return 'default';
    }
  };

  const getCoverageIcon = (type: string) => {
    switch (type) {
      case 'crop': return '🌾';
      case 'livestock': return '🐄';
      case 'equipment': return '🚜';
      case 'weather': return '🌦️';
      case 'liability': return '⚖️';
      default: return '📋';
    }
  };

  const totalPolicies = mockPolicies.length;
  const totalClaims = mockClaims.length;
  const pendingClaims = mockClaims.filter(c => c.status === 'pending').length;
  const totalCoverageValue = mockPolicies.reduce((sum, p) => sum + p.maxClaim, 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Halal Insurance Policy</h1>
        <p className="text-muted-foreground">Comprehensive Sharia-compliant insurance coverage for agricultural activities</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Available Policies</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{totalPolicies}</div>
            <p className="text-xs text-muted-foreground">Halal-certified policies</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Claims</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{totalClaims}</div>
            <p className="text-xs text-muted-foreground">All time claims</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Pending Claims</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{pendingClaims}</div>
            <p className="text-xs text-muted-foreground">Awaiting review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Coverage</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">${totalCoverageValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Maximum coverage</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="policies" className="space-y-4">
        <TabsList>
          <TabsTrigger value="policies">Insurance Policies</TabsTrigger>
          <TabsTrigger value="claims">Claims Management</TabsTrigger>
          <TabsTrigger value="halal">Halal Compliance</TabsTrigger>
        </TabsList>

        <TabsContent value="policies" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {mockPolicies.map((policy) => (
              <Card key={policy.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedPolicy(policy)}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center space-x-2">
                      <span className="text-2xl">{getCoverageIcon(policy.type)}</span>
                      <span>{policy.name}</span>
                    </CardTitle>
                    <div className="flex space-x-2">
                      <Badge variant="default">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Halal Certified
                      </Badge>
                    </div>
                  </div>
                  <CardDescription>{policy.coverage}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Annual Premium:</span>
                      <p className="font-medium">${policy.premium}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Max Claim:</span>
                      <p className="font-medium">${policy.maxClaim.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Deductible:</span>
                      <p className="font-medium">${policy.deductible}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Validity:</span>
                      <p className="font-medium">{policy.validityPeriod}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Policy Details Modal */}
          {selectedPolicy && (
            <Card className="mt-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{selectedPolicy.name} - Detailed Information</CardTitle>
                  <Button variant="outline" onClick={() => setSelectedPolicy(null)}>
                    Close
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium mb-2">Coverage Details</h4>
                  <p className="text-sm text-muted-foreground">{selectedPolicy.coverage}</p>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Eligibility Criteria</h4>
                  <ul className="text-sm space-y-1">
                    {selectedPolicy.eligibilityCriteria.map((criteria, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>{criteria}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Claim Process</h4>
                  <ol className="text-sm space-y-2">
                    {selectedPolicy.claimProcess.map((step, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Policy Exclusions</h4>
                  <ul className="text-sm space-y-1">
                    {selectedPolicy.exclusions.map((exclusion, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                        <span>{exclusion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="claims" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Insurance Claims</CardTitle>
              <CardDescription>Track and manage insurance claim submissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Claim ID</TableHead>
                      <TableHead>Policy Type</TableHead>
                      <TableHead>Farmer</TableHead>
                      <TableHead>Claim Amount</TableHead>
                      <TableHead>Date Submitted</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockClaims.map((claim) => (
                      <TableRow key={claim.id}>
                        <TableCell className="font-medium">{claim.id}</TableCell>
                        <TableCell>{claim.policyType}</TableCell>
                        <TableCell>{claim.farmerName}</TableCell>
                        <TableCell>${claim.claimAmount.toLocaleString()}</TableCell>
                        <TableCell>{new Date(claim.dateSubmitted).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(claim.status)} className="capitalize">
                            {claim.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="halal" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Halal Insurance Compliance</CardTitle>
              <CardDescription>Our commitment to Sharia-compliant insurance principles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg border border-green-200">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <div>
                  <h4 className="font-medium text-green-800">Sharia Certified</h4>
                  <p className="text-sm text-green-700">All our insurance products are certified by Islamic scholars and comply with Sharia principles</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-3">Takaful Principles</h4>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                      <span><strong>Mutual Cooperation:</strong> Based on cooperation and mutual assistance among participants</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                      <span><strong>Shared Responsibility:</strong> Participants share risks and benefits collectively</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                      <span><strong>Transparent Management:</strong> Clear and transparent fund management practices</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                      <span><strong>Surplus Distribution:</strong> Fair distribution of surplus among participants</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Prohibited Elements Avoided</h4>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                      <span><strong>Riba (Interest):</strong> No interest-based transactions or investments</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                      <span><strong>Gharar (Uncertainty):</strong> Contracts are clear and free from excessive uncertainty</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                      <span><strong>Maysir (Gambling):</strong> No speculative or gambling elements in policies</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                      <span><strong>Haram Investments:</strong> Funds not invested in prohibited business activities</span>
                    </li>
                  </ul>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-3">Sharia Board Certification</h4>
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Shield className="h-6 w-6 text-blue-600" />
                    <div>
                      <h5 className="font-medium">Certified by Islamic Finance Council</h5>
                      <p className="text-sm text-muted-foreground">Certificate No: IFC-2024-AGR-001</p>
                    </div>
                  </div>
                  <p className="text-sm">
                    Our insurance products have been thoroughly reviewed and approved by a panel of qualified Islamic scholars 
                    specializing in Islamic finance and insurance (Takaful). The certification ensures full compliance with 
                    Sharia principles and is renewed annually.
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">Fund Management Structure</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 border rounded-lg text-center">
                    <Users className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                    <h5 className="font-medium">Participant Fund</h5>
                    <p className="text-sm text-muted-foreground">75% - Claims and benefits</p>
                  </div>
                  <div className="p-4 border rounded-lg text-center">
                    <DollarSign className="h-8 w-8 mx-auto mb-2 text-green-600" />
                    <h5 className="font-medium">Operator Fund</h5>
                    <p className="text-sm text-muted-foreground">20% - Operations and management</p>
                  </div>
                  <div className="p-4 border rounded-lg text-center">
                    <Shield className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                    <h5 className="font-medium">Reserve Fund</h5>
                    <p className="text-sm text-muted-foreground">5% - Risk mitigation reserve</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default InsurancePolicy;