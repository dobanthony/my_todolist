import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://kwzycvjtkvfklisoueao.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3enljdmp0a3Zma2xpc291ZWFvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5MDkyOTEsImV4cCI6MjA3NzQ4NTI5MX0.4aTWpABtXOLC3nCOU_aXZlJFcUfu-2UN-3C9fsKtgYM'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
