import * as React from "react"
import {
  IconCamera,
  IconChartBar,
  IconDashboard,
  IconDatabase,
  IconFileAi,
  IconFileDescription,
  IconFileWord,
  IconFolder,
  IconHelp,
  IconInnerShadowTop,
  IconListDetails,
  IconReport,
  IconSearch,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react"

import { NavDocuments } from "@/components/UI_codes/nav-documents"
import { NavMain } from "@/components/UI_codes/nav-main"
import { NavSecondary } from "@/components/UI_codes/nav-secondary"
import { NavUser } from "@/components/UI_codes/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { MdDashboard } from "react-icons/md";
import { FaUsers } from "react-icons/fa6";
import { GiTakeMyMoney } from "react-icons/gi";
import { GrDeliver } from "react-icons/gr";
import { IoMdWallet } from "react-icons/io";
import { MdStoreMallDirectory } from "react-icons/md";
import { AiOutlineStock } from "react-icons/ai";
import { GiFarmer } from "react-icons/gi";
import { FaMoneyCheckDollar } from "react-icons/fa6";
import { SiGoogledataproc } from "react-icons/si";
import { RiAdminFill } from "react-icons/ri";
import { FaHandsHelping } from "react-icons/fa";
import { GiInjustice } from "react-icons/gi";
import { BiSolidReport } from "react-icons/bi";
import { FaBriefcase } from "react-icons/fa";



const data = {
  user: {
    name: "Admin",
    email: "rasco@gmail.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/admindashboard",
      icon: MdDashboard,
    },
    {
      title: "User Management",
      url: "/admindashboard/users",
      icon: FaUsers,
    },
    {
      title: "Manage Loans",
      url: "/admindashboard/loans",
      icon: GiTakeMyMoney,
    },
    {
      title: "Orders",
      url: "/admindashboard/orders",
      icon: GrDeliver,
    },
    {
      title: "Wallets",
      url: "/admindashboard/wallets",
      icon: IoMdWallet,
    },
    {
      title: "Markets",
      url: "/admindashboard/markets",
      icon: MdStoreMallDirectory,
    },
    {
      title: "Investors",
      url: "/admindashboard/investors",
      icon: AiOutlineStock,
    },
    {
      title: "Farmers",
      url: "/admindashboard/farmers",
      icon: GiFarmer,
    },
    {
      title: "Finance",
      url: "/admindashboard/finance",
      icon: FaMoneyCheckDollar,
    },
    {
      title: "Procurements",
      url: "/admindashboard/procurement",
      icon: SiGoogledataproc,
    },
    {
      title: "Admin Management",
      url: "/admindashboard/adminconsole",
      icon: RiAdminFill,
    },
    {
      title: "Subsidies & Grants",
      url: "/admindashboard/subsidy-and-grants",
      icon: FaHandsHelping,
    },
  ],
  navClouds: [
    {
      title: "Capture",
      icon: IconCamera,
      isActive: true,
      url: "#",
      items: [
        {
          title: "Active Proposals",
          url: "#",
        },
        {
          title: "Archived",
          url: "#",
        },
      ],
    },
    {
      title: "Proposal",
      icon: IconFileDescription,
      url: "#",
      items: [
        {
          title: "Active Proposals",
          url: "#",
        },
        {
          title: "Archived",
          url: "#",
        },
      ],
    },
    {
      title: "Prompts",
      icon: IconFileAi,
      url: "#",
      items: [
        {
          title: "Active Proposals",
          url: "#",
        },
        {
          title: "Archived",
          url: "#",
        },
      ],
    },
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "#",
      icon: IconSettings,
    },
    {
      title: "Get Help",
      url: "#",
      icon: IconHelp,
    },
   
  ],
  documents: [
    {
      name: "Terms and Conditions",
      url: "/admindashboard/terms-and-conditions",
      icon: GiInjustice,
    },
    {
      name: "Reports",
      url: "/admindashboard/reports",
      icon: BiSolidReport,
    },
    {
      name: "Our Insurance Policy",
      url: "/admindashboard/insurance-policy",
      icon: FaBriefcase,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {


  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="h-[60px]"></div>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <a href="#">
                <IconInnerShadowTop className="!size-5" />
                <span className="text-base font-semibold">Admin Console</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
