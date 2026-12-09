import { getSession } from "@/lib/auth/auth"
import Providers from "@/lib/auth/providers"
import { redirect } from 'next/navigation'
import { prisma } from "@/lib/prisma"

import MessageContainer from '@/components/contexts/MessageContainer/MessageContainer'

import Search from "@/components/ui/Search/Search"
import Navbar from "@/components/ui/Navbar/Navbar"

const DashboardRootLayout = async ({ children }) => {
    const session = await getSession()
    const users = await prisma.user.findMany();
    
    if (session) { 
        return <>
            <Providers session={session}>
                <MessageContainer>
                    <Navbar users={users} />
                    <Search />
                    <div className="pageContainer">
                        {children}
                    </div>
                </MessageContainer>
            </Providers>
        </> 
    }
    
    redirect('/login')
}

export default DashboardRootLayout