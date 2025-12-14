import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Button } from '../../../ui/button';
import { Textarea } from '../../../ui/textarea';
import { Input } from '../../../ui/input';
import { Label } from '../../../ui/label';
import { Badge } from '../../../ui/badge';
import { Separator } from '../../../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../ui/tabs';
import { FileText, Edit, Save, Eye, Clock } from 'lucide-react';

interface TermsSection {
  id: string;
  title: string;
  content: string;
  lastUpdated: string;
  updatedBy: string;
  version: string;
}

const mockTermsSections: TermsSection[] = [
  {
    id: 'general',
    title: 'General Terms of Service',
    content: `1. ACCEPTANCE OF TERMS
By accessing and using the AgriPlatform, you accept and agree to be bound by the terms and provision of this agreement.

2. PLATFORM OVERVIEW
AgriPlatform is a comprehensive agricultural marketplace connecting farmers, suppliers, delivery partners, and customers. Our platform facilitates trade, provides financial services, and supports agricultural development.

3. USER REGISTRATION
- Users must provide accurate and complete information during registration
- Users are responsible for maintaining the confidentiality of their account credentials
- Users must notify us immediately of any unauthorized use of their account

4. PROHIBITED ACTIVITIES
- Fraudulent or deceptive practices
- Violation of any applicable laws or regulations
- Interference with platform operations
- Harassment or abuse of other users

5. INTELLECTUAL PROPERTY
All content, trademarks, and data on this platform are the property of AgriPlatform or its licensors and are protected by applicable intellectual property laws.

6. LIMITATION OF LIABILITY
AgriPlatform shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues.

7. GOVERNING LAW
These terms shall be governed by and construed in accordance with the laws of [Jurisdiction].`,
    lastUpdated: '2024-03-01',
    updatedBy: 'Legal Team',
    version: '2.1'
  },
  {
    id: 'farmers',
    title: 'Farmer-Specific Terms',
    content: `1. FARMER REGISTRATION
- Farmers must provide valid farm documentation
- Agricultural experience and land ownership verification required
- Compliance with local agricultural regulations mandatory

2. LOAN SERVICES
- Interest-free loans are subject to approval based on farm assessment
- Loan repayment can be made through harvest sharing or cash payments
- Default on loans may result in account suspension

3. PRODUCT LISTINGS
- All agricultural products must meet quality standards
- Accurate product descriptions and pricing required
- Organic certification must be verified for organic products

4. HARVEST SHARING AGREEMENTS
- Predetermined formulas apply for loan repayment through harvest
- Quality standards must be maintained for shared harvest
- Delivery schedules must be adhered to

5. SUPPORT SERVICES
- Access to agricultural training and resources
- Technical support for sustainable farming practices
- Market information and pricing guidance

6. COMPLIANCE
- Adherence to food safety regulations
- Environmental protection standards compliance
- Fair labor practices requirement`,
    lastUpdated: '2024-02-15',
    updatedBy: 'Agricultural Team',
    version: '1.8'
  },
  {
    id: 'financial',
    title: 'Financial Services Terms',
    content: `1. WALLET SERVICES
- Digital wallets are provided for secure transactions
- Farmers receive both withdrawable and non-withdrawable wallets
- Transaction history is maintained for transparency

2. INTEREST-FREE LOANS
- Loans are provided without interest charges
- Repayment through harvest sharing or direct payment
- Loan eligibility based on farm assessment and credit evaluation

3. PAYMENT PROCESSING
- Secure payment gateway integration
- Multiple payment methods supported
- Transaction fees may apply for certain services

4. INVESTOR PARTICIPATION
- Accredited investors can participate in loan funding
- Returns are provided based on loan performance
- Investment risks are clearly disclosed

5. ESCROW SERVICES
- Funds are held in escrow for transaction security
- Release conditions clearly defined
- Dispute resolution mechanisms in place

6. ANTI-MONEY LAUNDERING
- KYC (Know Your Customer) procedures mandatory
- Suspicious transaction monitoring
- Compliance with financial regulations

7. DATA SECURITY
- Financial data encryption and protection
- Regular security audits and updates
- Privacy protection measures implemented`,
    lastUpdated: '2024-03-10',
    updatedBy: 'Finance Team',
    version: '2.3'
  },
  {
    id: 'marketplace',
    title: 'Marketplace Terms',
    content: `1. PRODUCT LISTINGS
- Accurate product descriptions mandatory
- Current pricing and availability required
- High-quality product images recommended

2. ORDER PROCESSING
- Orders processed based on availability
- Delivery timelines communicated clearly
- Order modifications subject to seller approval

3. QUALITY STANDARDS
- Products must meet specified quality criteria
- Organic and certification claims must be verified
- Customer feedback and ratings system in place

4. DELIVERY SERVICES
- Third-party delivery partners integrated
- Delivery tracking and updates provided
- Delivery timeframes and costs clearly stated

5. RETURN AND REFUND POLICY
- Return policy based on product type and condition
- Refunds processed according to payment method
- Quality-related returns handled promptly

6. DISPUTE RESOLUTION
- Mediation services available for disputes
- Resolution process outlined clearly
- Escalation procedures for unresolved issues

7. SELLER RESPONSIBILITIES
- Timely order fulfillment
- Quality maintenance during storage and transport
- Customer service and communication`,
    lastUpdated: '2024-02-28',
    updatedBy: 'Marketplace Team',
    version: '1.9'
  }
];

 function TermsConditions() {
  const [sections, setSections] = useState<TermsSection[]>(mockTermsSections);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editContent, setEditContent] = useState<string>('');

  const handleEditStart = (sectionId: string, currentContent: string) => {
    setEditingSection(sectionId);
    setEditContent(currentContent);
  };

  const handleSave = (sectionId: string) => {
    setSections(prev => prev.map(section => 
      section.id === sectionId 
        ? { 
            ...section, 
            content: editContent,
            lastUpdated: new Date().toISOString().split('T')[0],
            version: incrementVersion(section.version)
          }
        : section
    ));
    setEditingSection(null);
    setEditContent('');
  };

  const incrementVersion = (currentVersion: string): string => {
    const parts = currentVersion.split('.');
    const minor = parseInt(parts[1]) + 1;
    return `${parts[0]}.${minor}`;
  };

  const handleCancel = () => {
    setEditingSection(null);
    setEditContent('');
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Terms & Conditions</h1>
        <p className="text-muted-foreground">Manage platform terms of service and legal documentation</p>
      </div>

      {/* Overview Cards */}
    
      {/* Terms Sections */}
      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="farmers">Farmers</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="marketplace">Marketplace</TabsTrigger>
        </TabsList>

        {sections.map((section) => (
          <TabsContent key={section.id} value={section.id}>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{section.title}</CardTitle>
                    <CardDescription>
                      Version {section.version} • Last updated: {new Date(section.lastUpdated).toLocaleDateString()} by {section.updatedBy}
                    </CardDescription>
                  </div>
                  <div className="flex space-x-2">
                    {editingSection === section.id ? (
                      <>
                        <Button size="sm" onClick={() => handleSave(section.id)}>
                          <Save className="h-4 w-4 mr-1" />
                          Save
                        </Button>
                        <Button size="sm" variant="outline" onClick={handleCancel}>
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleEditStart(section.id, section.content)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {editingSection === section.id ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="title">Section Title</Label>
                      <Input 
                        id="title" 
                        defaultValue={section.title} 
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="content">Content</Label>
                      <Textarea
                        id="content"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="mt-1 min-h-[400px] font-mono text-sm"
                        placeholder="Enter terms and conditions content..."
                      />
                    </div>
                  </div>
                ) : (
                  <div className="prose max-w-none">
                    <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                      {section.content}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Version History */}
      <Card>
        <CardHeader>
          <CardTitle>Version History</CardTitle>
          <CardDescription>Track changes and updates to terms and conditions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sections.map((section) => (
              <div key={section.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">{section.title}</h4>
                  <p className="text-sm text-muted-foreground">
                    Version {section.version} • Updated by {section.updatedBy}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm">{new Date(section.lastUpdated).toLocaleDateString()}</p>
                  <Badge variant="outline">Current</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Legal Notice */}
      <Card>
        <CardHeader>
          <CardTitle>Legal Notice</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-muted/50 p-4 rounded-lg">
            <p className="text-sm text-muted-foreground">
              <strong>Important:</strong> Any changes to the Terms and Conditions should be reviewed by the legal team 
              before publication. Users will be notified of significant changes and may be required to accept updated 
              terms before continuing to use the platform. All changes are logged and versioned for compliance purposes.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default TermsConditions;