import { LoginForm } from '@/components/UI_codes/login-form'
import { useAuth } from '@/context/AuthContext';
import { Leaf } from 'lucide-react'
import React, { useState } from 'react'

function AdminSignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { signInWithEmail, userProfile, loading, clearError, error, signAdmin } = useAuth();

const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    
        try {
      // const profile = await signInWithEmail(email, password);
      // const profile = await signAdmin({email, password});
      // console.log(profile)

    } catch (err) {
      // error is already set in context, you can log or ignore here
    }
  };


  return ( 
    <div>
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                <Leaf className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold">Agro-Bridge Admin</span>
            </div>
            </div>
        </div>
      </header>
  <div className='flex items-center justify-center min-h-screen w-full bg-[url(../../../assets/images/corn.jpg)] bg-cover bg-center'>

      <LoginForm className='w-1/2' />
    </div>
    </div>
    
  )
}

export default AdminSignInPage