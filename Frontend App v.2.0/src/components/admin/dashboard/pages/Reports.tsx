import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../ui/tabs';
import { Calendar } from '../../../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../../../ui/popover';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Download, Calendar as CalendarIcon, FileText, TrendingUp, Users, DollarSign } from 'lucide-react';
import { format } from "date-fns";

interface Report {
  id: string;
  name: string;
  type: 'financial' | 'user_activity' | 'loan_performance' | 'market_analytics' | 'operational';
  generatedBy: string;
  generatedDate: string;
  status: 'completed' | 'generating' | 'failed';
  size: string;
  description: string;
}

const mockReports: Report[] = [
  {
    id: 'RPT001',
    name: 'Monthly Financial Summary - March 2024',
    type: 'financial',
    generatedBy: 'System',
    generatedDate: '2024-03-01',
    status: 'completed',
    size: '2.3 MB',
    description: 'Comprehensive financial overview including revenue, expenses, and profit analysis'
  },
  {
    id: 'RPT002',
    name: 'User Activity Report - Q1 2024',
    type: 'user_activity',
    generatedBy: 'Admin User',
    generatedDate: '2024-03-08',
    status: 'completed',
    size: '1.8 MB',
    description: 'User engagement metrics, registration trends, and platform usage statistics'
  },
  {
    id: 'RPT003',
    name: 'Loan Performance Analysis - March 2024',
    type: 'loan_performance',
    generatedBy: 'Finance Team',
    generatedDate: '2024-03-10',
    status: 'generating',
    size: 'N/A',
    description: 'Loan approval rates, repayment performance, and risk assessment'
  },
  {
    id: 'RPT004',
    name: 'Market Analytics - Weekly Summary',
    type: 'market_analytics',
    generatedBy: 'System',
    generatedDate: '2024-03-09',
    status: 'completed',
    size: '3.1 MB',
    description: 'Market trends, price analysis, and trading volume statistics'
  }
];

const financialData = [
  { month: 'Jan', revenue: 45000, expenses: 32000, profit: 13000 },
  { month: 'Feb', revenue: 52000, expenses: 35000, profit: 17000 },
  { month: 'Mar', revenue: 48000, expenses: 33000, profit: 15000 },
  { month: 'Apr', revenue: 61000, expenses: 38000, profit: 23000 },
  { month: 'May', revenue: 55000, expenses: 36000, profit: 19000 },
  { month: 'Jun', revenue: 67000, expenses: 41000, profit: 26000 },
];

const userActivityData = [
  { month: 'Jan', farmers: 120, customers: 450, suppliers: 35, investors: 15 },
  { month: 'Feb', farmers: 135, customers: 520, suppliers: 42, investors: 18 },
  { month: 'Mar', farmers: 148, customers: 580, suppliers: 38, investors: 22 },
  { month: 'Apr', farmers: 162, customers: 620, suppliers: 45, investors: 25 },
  { month: 'May', farmers: 175, customers: 680, suppliers: 48, investors: 28 },
  { month: 'Jun', farmers: 188, customers: 720, suppliers: 52, investors: 32 },
];

const loanTypeData = [
  { name: 'Crop Loans', value: 45, color: '#8884d8' },
  { name: 'Livestock Loans', value: 30, color: '#82ca9d' },
  { name: 'Equipment Loans', value: 25, color: '#ffc658' },
];

export function Reports() {
  const [reports] = useState<Report[]>(mockReports);
  const [selectedDateRange, setSelectedDateRange] = useState<{from?: Date, to?: Date}>({});
  const [reportType, setReportType] = useState<string>('all');

  const filteredReports = reports.filter(report => 
    reportType === 'all' || report.type === reportType
  );

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'generating': return 'secondary';
      case 'failed': return 'destructive';
      default: return 'default';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'financial': return 'bg-green-100 text-green-800';
      case 'user_activity': return 'bg-blue-100 text-blue-800';
      case 'loan_performance': return 'bg-purple-100 text-purple-800';
      case 'market_analytics': return 'bg-orange-100 text-orange-800';
      case 'operational': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Reports</h1>
          <p className="text-muted-foreground">Generate and view platform analytics and performance reports</p>
        </div>
        
        <Button>
          <FileText className="h-4 w-4 mr-2" />
          Generate Report
        </Button>
      </div>

      {/* Overview Cards */}
    

      <Tabs defaultValue="analytics" className="space-y-4">
        <TabsList>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="reports">Report Library</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="analytics" className="space-y-4">
          {/* Financial Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Financial Performance</CardTitle>
                <CardDescription>Revenue, expenses, and profit trends</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={financialData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="revenue" fill="#8884d8" name="Revenue" />
                    <Bar dataKey="expenses" fill="#82ca9d" name="Expenses" />
                    <Bar dataKey="profit" fill="#ffc658" name="Profit" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
                <CardDescription>User registration trends by type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={userActivityData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="farmers" stroke="#8884d8" name="Farmers" strokeWidth={2} />
                    <Line type="monotone" dataKey="customers" stroke="#82ca9d" name="Customers" strokeWidth={2} />
                    <Line type="monotone" dataKey="suppliers" stroke="#ffc658" name="Suppliers" strokeWidth={2} />
                    <Line type="monotone" dataKey="investors" stroke="#ff7300" name="Investors" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Loan Distribution</CardTitle>
                <CardDescription>Breakdown by loan type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={loanTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {loanTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Key Metrics</CardTitle>
                <CardDescription>Platform performance indicators</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm">Loan Approval Rate</span>
                  <Badge variant="default">87%</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm">Average Order Value</span>
                  <Badge variant="outline">$125</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm">Customer Satisfaction</span>
                  <Badge variant="default">4.6/5</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm">Platform Uptime</span>
                  <Badge variant="default">99.8%</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Report Library</CardTitle>
              <CardDescription>Access and download generated reports</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="financial">Financial</SelectItem>
                    <SelectItem value="user_activity">User Activity</SelectItem>
                    <SelectItem value="loan_performance">Loan Performance</SelectItem>
                    <SelectItem value="market_analytics">Market Analytics</SelectItem>
                    <SelectItem value="operational">Operational</SelectItem>
                  </SelectContent>
                </Select>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDateRange.from ? (
                        selectedDateRange.to ? (
                          `${format(selectedDateRange.from, "LLL dd, y")} - ${format(selectedDateRange.to, "LLL dd, y")}`
                        ) : (
                          format(selectedDateRange.from, "LLL dd, y")
                        )
                      ) : (
                        "Pick a date range"
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      initialFocus
                      mode="range"
                      selected={selectedDateRange}
                      onSelect={setSelectedDateRange}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Generated By</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{report.name}</p>
                            <p className="text-sm text-muted-foreground">{report.description}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(report.type)}`}>
                            {report.type.replace('_', ' ')}
                          </span>
                        </TableCell>
                        <TableCell>{report.generatedBy}</TableCell>
                        <TableCell>{new Date(report.generatedDate).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(report.status)} className="capitalize">
                            {report.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{report.size}</TableCell>
                        <TableCell>
                          {report.status === 'completed' && (
                            <Button variant="outline" size="sm">
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scheduled" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Reports</CardTitle>
              <CardDescription>Automated report generation schedules</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { name: 'Daily Financial Summary', frequency: 'Daily at 6:00 AM', nextRun: '2024-03-11 06:00', status: 'Active' },
                  { name: 'Weekly User Activity', frequency: 'Every Monday at 8:00 AM', nextRun: '2024-03-11 08:00', status: 'Active' },
                  { name: 'Monthly Loan Performance', frequency: 'First day of month at 9:00 AM', nextRun: '2024-04-01 09:00', status: 'Active' },
                  { name: 'Quarterly Business Review', frequency: 'Quarterly', nextRun: '2024-04-01 10:00', status: 'Paused' },
                ].map((schedule, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">{schedule.name}</h4>
                      <p className="text-sm text-muted-foreground">{schedule.frequency}</p>
                      <p className="text-xs text-muted-foreground">Next run: {schedule.nextRun}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={schedule.status === 'Active' ? 'default' : 'secondary'}>
                        {schedule.status}
                      </Badge>
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
export default Reports
