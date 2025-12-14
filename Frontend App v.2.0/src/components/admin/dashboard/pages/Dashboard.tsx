import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartBarInteractive } from '@/components/UI_codes/barChartInteractive'
import { ChartBarMultiple } from '@/components/UI_codes/BarChartMultiple'
import { ChartAreaInteractive } from '@/components/UI_codes/chart-area-interactive'
import { ChartPieLegend } from '@/components/UI_codes/pieChartwithLegend'
import { ChartBarDefault } from '@/components/UI_codes/smallBarChart'
import React from 'react'


interface DashboardProps {
  userProfile: {
      id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string; // ADMIN, FARMER, INVESTOR, etc.

  };
  dashboardData: string[];
}

function Dashboard({ dashboardData, userProfile }: DashboardProps) {
  return (
    <div>
      <Card className='flex flex-col gap-4 justify-start p-4 m-4 w-full border-b border-border bg-card'>
                <Card>
                  <CardHeader>
                    <CardTitle> <p>
                      <strong className='font-poppins text-4xl'>Welcome back {userProfile.firstName} {userProfile.lastName}!</strong>
                      <p className='text-sm text-gray-500 dark:text-gray-400'>
                      Admin Console - Dashboards and Reports
                      </p>
                    </p></CardTitle>
                    <CardDescription>All statistics are based on daily data collections.</CardDescription>
                  </CardHeader>
                </Card>
                <Card className='flex flex-col border-none'>
                 <ChartAreaInteractive />
                 <div className='grid grid-cols-3 gap-4 mt-4 mb-4'>
                  <ChartPieLegend tittle="User Accounts" description="January - June 2024" />
                  <ChartBarDefault title="Loan Applications" description="January - June 2024" percentage='6.8' />
                  <ChartBarDefault title="User Engagement by page" description="January - June 2024" percentage='25.8' />
                 </div>
                 <div className='w-1/3 h-full'>
                 </div>
                 <ChartBarMultiple />
                 <ChartBarInteractive />
                </Card>
    
                <div>
                  <div>
                  </div>
                </div>
              </Card>
    </div>
  )
}

export default Dashboard