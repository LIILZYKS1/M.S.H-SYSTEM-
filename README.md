# M.S HEALTHCARE — starter project

A learning/development foundation for Mwingi Specialist Hospital. This is **not production-ready** and must only use fictional test data.

## Requirements
- Windows 11
- Node.js LTS (install from https://nodejs.org/)
- A Supabase account/project (https://supabase.com/)

## Start the project
1. Extract this ZIP to a folder such as `C:\Projects\MS-HEALTHCARE`.
2. Open that folder in Visual Studio Code.
3. In VS Code choose Terminal → New Terminal.
4. Run `npm install`.
5. Copy `.env.example` to `.env.local`.
6. In Supabase, copy the Project URL and anon/public key into `.env.local`.
7. In Supabase SQL Editor, run `supabase/schema.sql`.
8. Run `npm run dev` and open http://localhost:3000.

## Included
- Patient sign-up and sign-in using Supabase Auth
- Patient dashboard
- Appointment requests
- Callback/consultation requests
- Prescription enquiries
- Initial database schema with Row Level Security policies

## Important safety notes
This is a starter for learning and demonstration only. Before any real patient data is used, the hospital must approve the system and a qualified team must review privacy/legal compliance, access controls, server-side authorization, audit logging, backups, incident response, secure deployment, and clinical workflows. Do not put real patient data in this development project.
