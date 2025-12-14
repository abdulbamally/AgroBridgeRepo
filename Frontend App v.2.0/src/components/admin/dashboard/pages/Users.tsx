import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Label } from '@radix-ui/react-label'
import { Separator } from '@radix-ui/react-select'
import { ArrowLeft } from 'lucide-react'
import React, { useState } from 'react'
import SearchTable from './SearchTable'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { apiService } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { UserProfile } from './UserProfileViewer'


interface searchForm {
  mode: string ,
  query: string
}

const initialFormData: searchForm = {
  mode: '',
  query: ''
}

interface UsersSearchResult {
  serialNo: string
  firstName: string
  surName: string
  email: string
  phoneNumber: string
  state: string
  lga: string
  accountStatus: string
  role: string
  gender: string
}

function Users() {
  const [formData, setFormData] = useState<searchForm>(initialFormData);
  // const [Data, setData] = useState<UsersSearchResult>();
  // const [loading, setloading] = useState<boolean>(false);
  // const [error, setError] = useState<string | null>();
  const { token, userProfile } = useAuth();
  // We'll perform searches manually when the user clicks the Search button.
  const [results, setResults] = useState<UsersSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
 
 
  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  function handleSearchUsers() {    
    // Validate input: both mode and query must be provided
    if (!formData.mode || formData.mode.trim() === '') {
      setError('Please select a search mode');
      return;
    }
    if (!formData.query || formData.query.trim() === '') {
      setError('Please enter a search query');
      return;
    }

    setError(null);
    setLoading(true);
    setResults([]);

    // Note: apiService.searchUsers expects (token, searchQuery, mode)
    apiService.searchUsers(token!, formData.query, formData.mode)
      .then((res: any) => {
        // normalize response
        const users = res?.users ?? res ?? [];
        setResults(users as UsersSearchResult[]);
      })
      .catch((err: any) => {
        console.error('User search failed', err);
        setError(err?.message || 'Failed to search users');
      })
      .finally(() => setLoading(false));


  }

  return (
    <div>
      <Card className='flex flex-col'>
        <Card className='p-4 h-fit border-none rounded-t-lg bg-neutral-100 '>
          <div className='text-base font-semibold '>
              <p className='text-7xl text-neutral-700 leading-none font-bold'>User Management</p>
              <p className='text-neutral-500'>Manage platform users, view profiles, and monitor activity.</p>

          </div>
        </Card>
        
        <Card className=' border-none p-4'>
          <Card className='flex space-between p-4 bg-neutral-200'>
          <div>
            <div  className='flex justify-start items-center gap-6'>
              <p className=' leading-none font-bold mb-1 '>Find Users By:</p>
               <div className='w-1/3'>
               <Select value={formData.mode} onValueChange={(e) => handleInputChange("mode", e)}>
                  <SelectTrigger>
                    <SelectValue placeholder="SELECT" />
                  </SelectTrigger>
                <SelectContent>
                    
                      <SelectItem value='ID'>ID</SelectItem>
                      <SelectItem value='EMAIL'>EMAIL</SelectItem>
                      <SelectItem value='LGA'>LGA</SelectItem>
                      <SelectItem value='FARMINGTYPE'>FARMING TYPE</SelectItem>
                      <SelectItem value='CROPTYPE'>CROP TYPE</SelectItem>
                      <SelectItem value='LIVESTOCKTYPE'>LIVESTOCK TYPE</SelectItem>
                   
                  </SelectContent>
                </Select>
               </div>
              
              
              
              
              {formData.mode !== '' && (
                <div className="flex items-center space-x-2">
                <Label htmlFor="user-email">{formData.mode}:</Label>
                <Input 
                    id="user-email" 
                    type="text" 
                    value={formData.query}  // <-- Add this
                    onChange={(e) => handleInputChange("query", e.target.value)} 
                    className="border p-2" 
                    placeholder="Enter the search querry " />
              </div>
              )}
              <Button variant="default" onClick={()=> handleSearchUsers()} className=" w-fit">
                Search
              </Button>
            </div>
          </div>
          </Card>
          
          <Card className='bg-neutral-950 flex  p-2 text-neutral-50 h-full'>
     
            {loading ? (
              <div className='flex items-center w-full'><div className='comp-loader'></div></div>
            ) : error ? (
              <div>{error}</div>
            ) : (
              <div className="relative w-full flex">
                {/* Left: table area */}
                <div className="flex-1 overflow-auto">
                  <SearchTable userData={results || []} onSelectUser={(u) => setSelectedUser(u)} />
                </div>

                {/* Right: inline panel that lives inside the same card (not fixed) */}
                <AnimatePresence>
                  {selectedUser && (
                    <motion.div
                      initial={{ x: '100%', opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: '100%', opacity: 0 }}
                      transition={{ type: 'tween', duration: 0.28 }}
                      className="relative w-full md:w-1/2 lg:w-2/5 bg-white z-40 shadow-xl overflow-auto border-l"
                    >
                      <div className="p-4 border-b bg-white">
                        <button onClick={() => setSelectedUser(null)} className="inline-flex items-center gap-2 text-sm text-gray-700">
                          <ArrowLeft /> Back
                        </button>
                      </div>
                      <div className="p-4">
                        {/* If parent (Users) received the full user from SearchTable, render it directly */}
                        {selectedUser && <UserProfile user={selectedUser as any} />}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            
            
            
          </Card>
        </Card>
      </Card>
    </div>
  )
}

export default Users