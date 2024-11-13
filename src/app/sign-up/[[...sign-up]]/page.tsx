"use client"
import { SignUp } from '@clerk/nextjs'
import { useStore } from '@/context/StoreContext'
import { useEffect } from 'react';

export default function Page() {
  const {AuthCheckStore} = useStore()

  useEffect(()=>{
    AuthCheckStore.setIsFromSignUp(true)
  },[])

  return <div className='flex items-center justify-center auth-backGround'> <SignUp/></div>
}