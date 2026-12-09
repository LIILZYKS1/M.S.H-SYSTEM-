import fs from 'fs'; import { createClient } from '@supabase/supabase-js';
for (const l of fs.readFileSync('.env.local','utf8').split(/\r?\n/)) { const i=l.indexOf('='); if(i>0) process.env[l.slice(0,i).trim()]=l.slice(i+1).trim(); }
const sb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY); for(const t of ['hospital_visits','patients','appointments','billing','diagnostics','inventory','staff']){const r=await sb.from(t).select('*').limit(1); console.log(t, r.error ? 'ERR:'+r.error.message : 'OK -> '+Object.keys(r.data[0]||{}).join(','));}
