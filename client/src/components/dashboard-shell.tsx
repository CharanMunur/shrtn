import { useNavigate, useLocation, Routes, Route, Navigate } from "react-router-dom"
import { motion } from "framer-motion"
import { Menu } from "@base-ui/react/menu"
import {
  GridDashboard02Icon,
  LinkSlantIcon,
  GraphBarLineIcon,
  LogOutRightIcon,
  Settings01Icon,
  SunIcon,
  MoonIcon,
  LaptopIcon,
  ThreeDotsMenuHorizontalIcon,
  UserIcon,
  QrIcon,
  PlusIcon,
} from "@/components/icons"
import { useAuth } from "@/providers/auth-provider"
import { useTheme } from "@/providers/theme-provider"
import { DashboardPage } from "@/pages/DashboardPage"
import { MyLinksPage } from "@/pages/MyLinksPage"
import { AnalyticsPage } from "@/pages/AnalyticsPage"
import { ShortenPage } from "@/pages/ShortenPage"
import { SettingsPage } from "@/pages/SettingsPage"
import { PersonalInfoPage } from "@/pages/PersonalInfoPage"
import { QrCodesPage } from "@/pages/QrCodesPage"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  SidebarProvider,
  useSidebar,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
  SidebarRail,
} from "@/components/ui/sidebar"

type Page = "dashboard" | "shorten" | "links" | "analytics" | "settings" | "personal-info" | "qrcodes"

const NAV_ITEMS: { id: Exclude<Page, "settings" | "personal-info">; label: string; icon: React.ReactNode }[] = [
  { id: "dashboard", label: "Dashboard", icon: <GridDashboard02Icon className="size-[17px]" aria-hidden /> },
  { id: "shorten", label: "Shorten URL", icon: <PlusIcon className="size-[17px]" aria-hidden /> },
  { id: "links", label: "My Links", icon: <LinkSlantIcon className="size-[17px]" aria-hidden /> },
  { id: "qrcodes", label: "QR Codes", icon: <QrIcon className="size-[17px]" aria-hidden /> },
  { id: "analytics", label: "Analytics", icon: <GraphBarLineIcon className="size-[17px]" aria-hidden /> },
]

const accountItemClass = "mx-1 my-1 flex min-h-10 md:min-h-9 cursor-pointer items-center justify-between gap-3 rounded-[8px] px-3 text-sm outline-none data-highlighted:bg-selected [&_svg]:size-4 [&_svg]:text-muted-foreground"

export function DashboardShell() {
  return (
    <SidebarProvider className="min-h-0">
      <DashboardLayout />
    </SidebarProvider>
  )
}

function DashboardLayout() {
  const { setOpenMobile } = useSidebar()
  const { email, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  const pathname = location.pathname.replace(/\/$/, "")
  const page: Page = (() => {
    if (pathname.includes("/dashboard/shorten")) return "shorten"
    if (pathname.includes("/dashboard/links")) return "links"
    if (pathname.includes("/dashboard/qrcodes")) return "qrcodes"
    if (pathname.includes("/dashboard/analytics")) return "analytics"
    if (pathname.includes("/dashboard/settings")) return "settings"
    if (pathname.includes("/dashboard/personal-info")) return "personal-info"
    return "dashboard"
  })()

  function navigateTo(p: Page) {
    setOpenMobile(false)
    navigate(p === "dashboard" ? "/dashboard" : `/dashboard/${p}`)
  }

  function viewAnalytics(shortCode: string) {
    navigate(`/dashboard/analytics/${shortCode}`)
  }

  const username = email ? email.split("@")[0] : "User"
  const initials = username.slice(0, 2).toUpperCase()

  const pageLabel =
    NAV_ITEMS.find((n) => n.id === page)?.label ??
    (page === "settings" ? "Settings" : page === "personal-info" ? "Personal Info" : "Dashboard")

  return (
    <div className="flex h-dvh w-full min-w-0 overflow-hidden bg-background">
      <Sidebar collapsible="icon" className="border-sidebar-border">
        <SidebarHeader className="h-14 shrink-0 flex-row items-center border-b border-sidebar-border px-6 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2">
          <button
            type="button"
            aria-label="Go to dashboard"
            className="flex h-8 items-center justify-center rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer group-data-[collapsible=icon]:w-8"
            onClick={() => navigateTo("dashboard")}
          >
            <img
              src="/logo.svg"
              className="h-[22px] w-auto dark:invert select-none group-data-[collapsible=icon]:hidden"
              alt=""
            />
            <img
              src="/favicon.svg"
              className="hidden size-[19px] invert dark:invert-0 select-none group-data-[collapsible=icon]:block"
              alt=""
            />
          </button>
        </SidebarHeader>

        {/* Navigation links */}
        <SidebarContent className="px-3 py-4 group-data-[collapsible=icon]:px-2">
          <SidebarGroup className="p-0">
            <SidebarGroupContent>
              <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
                {NAV_ITEMS.map((item) => {
                  const active = page === item.id
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={active}
                        aria-label={item.label}
                        aria-current={active ? "page" : undefined}
                        onClick={() => navigateTo(item.id)}
                        tooltip={item.label}
                        className="h-11 md:h-9 gap-2.5 rounded-[10px] px-3 cursor-pointer text-[13.5px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted data-active:bg-selected data-active:text-foreground data-active:inset-ring data-active:inset-ring-selected-border data-active:hover:bg-selected data-active:hover:text-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! [&_svg]:size-[17px]"
                      >
                        {item.icon}
                        <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                      </SidebarMenuButton>
                      {item.id === "shorten" && (
                        <SidebarSeparator
                          aria-hidden
                          className="mx-3 mt-3 mb-2 data-horizontal:w-auto group-data-[collapsible=icon]:mx-1.5"
                        />
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        {/* Footer: User Profile & Menu */}
        <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2">
          <SidebarMenu>
            <SidebarMenuItem className="flex group-data-[collapsible=icon]:justify-center">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`Account menu for ${username}`}
                  className="flex w-full min-w-0 items-center gap-2.5 rounded-[12px] border border-shell-border bg-shell p-2.5 text-left transition-colors duration-150 hover:bg-selected aria-expanded:border-selected-border aria-expanded:bg-selected cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:p-0"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-panel border border-panel-border text-sidebar-foreground text-xs font-medium">
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-[13px] font-medium text-sidebar-foreground truncate leading-tight">
                      {username}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate leading-tight">
                      Free plan
                    </p>
                  </div>
                  <ThreeDotsMenuHorizontalIcon className="size-4 text-muted-foreground shrink-0 group-data-[collapsible=icon]:hidden" aria-hidden />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  side="top"
                  align="start"
                  sideOffset={9}
                  className="w-64 max-w-[calc(100vw-1.5rem)] rounded-[14px] border border-panel-border bg-panel p-0 shadow-sm ring-4 ring-shell"
                >
                  <div className="flex items-center gap-2.5 border-b px-3.5 py-3">
                    <span className="ui-icon-tile size-8 shrink-0 text-xs font-medium">{initials}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{username}</p>
                      <p className="truncate text-[11px] text-muted-foreground" title={email ?? undefined}>{email}</p>
                    </div>
                    <Menu.Item
                      aria-label="Settings"
                      title="Settings"
                      onClick={() => navigateTo("settings")}
                      className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[8px] text-muted-foreground outline-none data-highlighted:bg-selected data-highlighted:text-foreground"
                    >
                      <Settings01Icon className="size-4" aria-hidden />
                    </Menu.Item>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
                    <span className="text-sm">Theme</span>
                    <Menu.RadioGroup
                      aria-label="Theme"
                      value={theme}
                      onValueChange={setTheme}
                      className="flex gap-0.5 rounded-[9px] border border-shell-border bg-shell p-0.5"
                    >
                      {([
                        { id: "system", icon: LaptopIcon, label: "System" },
                        { id: "light", icon: SunIcon, label: "Light" },
                        { id: "dark", icon: MoonIcon, label: "Dark" },
                      ] as const).map(({ id, icon: Icon, label }) => (
                        <Menu.RadioItem
                          key={id}
                          value={id}
                          title={label}
                          label={label}
                          aria-label={label}
                          className="grid size-7 cursor-pointer place-items-center rounded-[6px] text-muted-foreground outline-none data-highlighted:text-foreground data-checked:bg-panel data-checked:text-foreground data-checked:inset-ring data-checked:inset-ring-selected-border focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <Icon className="size-3.5" aria-hidden />
                        </Menu.RadioItem>
                      ))}
                    </Menu.RadioGroup>
                  </div>

                  <Menu.Item className={accountItemClass} onClick={() => navigateTo("personal-info")}>
                    Personal info
                    <UserIcon aria-hidden />
                  </Menu.Item>
                  <DropdownMenuSeparator className="mx-0 my-0" />
                  <Menu.Item className={accountItemClass} onClick={logout}>
                    Log out
                    <LogOutRightIcon aria-hidden />
                  </Menu.Item>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      {/* Main Content Area */}
      <SidebarInset className="flex flex-col flex-1 min-w-0 overflow-hidden bg-background">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/95 px-4 sm:px-6 backdrop-blur-xs">
          <div className="flex items-center gap-3 min-w-0">
            <SidebarTrigger className="size-10 -ml-2 md:ml-0 md:size-8 cursor-pointer rounded-[8px] text-muted-foreground hover:text-foreground hover:bg-black/[0.045] dark:hover:bg-white/[0.055]" />
            <div className="h-4 w-px bg-border" aria-hidden="true" />
            <span className="text-sm font-semibold text-foreground truncate">{pageLabel}</span>
          </div>
        </header>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 sm:px-6 lg:px-8">
          <div className="@container mx-auto w-full min-w-0 max-w-6xl">
            <Routes>
              <Route path="/" element={<AnimatedPage><DashboardPage onNavigate={navigateTo} /></AnimatedPage>} />
              <Route path="/shorten" element={<AnimatedPage><ShortenPage /></AnimatedPage>} />
              <Route path="/links" element={<AnimatedPage><MyLinksPage onViewAnalytics={viewAnalytics} /></AnimatedPage>} />
              <Route path="/qrcodes" element={<AnimatedPage><QrCodesPage /></AnimatedPage>} />
              <Route path="/analytics" element={<AnimatedPage><AnalyticsPage /></AnimatedPage>} />
              <Route path="/analytics/:shortCode" element={<AnimatedPage><AnalyticsPage /></AnimatedPage>} />
              <Route path="/settings" element={<AnimatedPage><SettingsPage /></AnimatedPage>} />
              <Route path="/personal-info" element={<AnimatedPage><PersonalInfoPage /></AnimatedPage>} />
              <Route path="*" element={<Navigate to="" replace />} />
            </Routes>
          </div>
        </div>
      </SidebarInset>
    </div>
  )
}

function AnimatedPage({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="w-full"
    >
      {children}
    </motion.div>
  )
}
