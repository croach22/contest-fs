"use client"
import { useStore } from '@/context/StoreContext'
import { LoginType } from '@/lib/utils'
import { SignIn } from '@clerk/nextjs'
import { useEffect } from 'react'

export default function Page() {
  const {UserStore} = useStore()
  useEffect(()=>{
    UserStore.setIsFrom(LoginType.signIn)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])
  return<div className='flex items-center justify-center auth-backGround'> <SignIn /></div>
}