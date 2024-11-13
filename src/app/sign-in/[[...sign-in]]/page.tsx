"use client"
import { useStore } from '@/context/StoreContext'
import { SignIn } from '@clerk/nextjs'
import { useEffect } from 'react'

export default function Page() {
  const {AuthCheckStore} = useStore()
  useEffect(()=>{
    AuthCheckStore.setIsFromSignUp(false)
  },[])
  return<div className='flex items-center justify-center auth-backGround'> <SignIn /></div>
}