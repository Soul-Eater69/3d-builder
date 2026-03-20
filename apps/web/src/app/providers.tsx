'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useState } from 'react'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 2,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#0D1428',
            color: '#F0F4FF',
            border: '1px solid #1A2540',
            borderRadius: '8px',
            fontSize: '14px',
          },
          success: {
            iconTheme: { primary: '#6C63FF', secondary: '#F0F4FF' },
          },
          error: {
            iconTheme: { primary: '#EF4444', secondary: '#F0F4FF' },
          },
        }}
      />
    </QueryClientProvider>
  )
}
