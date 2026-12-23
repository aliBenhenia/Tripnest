"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search, Home, Compass, Heart, User, Menu, LogOut, LogIn, Plane, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import useAuthRedux from "@/hooks/useAuthRedux"
import { useState, useEffect } from "react"
import { useAppSelector } from "@/lib/redux/hooks"
import { useRouter } from "next/navigation"
import { useAppDispatch } from "@/lib/redux/hooks";
import {setUserSuccess} from "@/lib/redux/slices/userSlice"
import api, { hasSession, saves } from "@/lib/api"
import { setSavedCount } from "@/lib/redux/slices/savedItemsSlice"
import { avatarUrl } from "@/lib/avatar"
import TripnestLogo from "./logo"
import NotificationButton from "@/components/notification"

export default function BottomNavigation() {
  const pathname = usePathname()
  const { user: authUser, logout } = useAuthRedux()
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const router = useRouter()
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (!hasSession()) {
      setIsAuthenticated(false)
      return
    }
    let current = true
    setIsAuthenticated(true)
    Promise.all([api.get("/users/profile"), saves.list()])
      .then(([profile, saved]) => {
        if (!current) return
        dispatch(setUserSuccess(profile.data.data.user))
        dispatch(setSavedCount(saved.length))
      })
      .catch((error) => {
        if (current && error.status === 401) {
          logout()
          setIsAuthenticated(false)
        }
      })
    return () => { current = false }
  }, [pathname, dispatch, logout])
  // Get user from Redux store
  const reduxUser = useAppSelector(state => state.user.currentUser)
  
  // Use either Redux user or auth user
  const user = reduxUser || authUser
  
  const navigation = [
    {
      name: "Home",
      href: "/",
      icon: Home,
    },
    {
      name: "Search",
      href: "/place",
      icon: Search,
    },
    {
      name: "Planner",
      href: "/planner",
      icon: Plane,
    },
    {
      name: "Stops",
      href: "/trips",
      icon: Compass,
    },
    {
      name: "Saved",
      href: "/saved",
      icon: Heart,
    },
    {
      name: "Profile",
      href: isAuthenticated ? "/profile" : "/auth/login",
      icon: User,
    },
  ]

  // Get the number of saved items from Redux store
  const savedItemsCount = useAppSelector(state => state.savedItems.count)

  const handleLogout = () => {
    logout()
    setShowProfileMenu(false)
    setIsAuthenticated(false);
    // If the current page is one that requires authentication, redirect to home
    router.push('/')
  }

  const toggleProfileMenu = () => {
    setShowProfileMenu(!showProfileMenu)
  }

  return (
    <>
      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-sand-50/95 backdrop-blur border-t border-ink/10 flex justify-around py-2 md:hidden z-[45]">
        {navigation.filter((item) => item.name !== 'Stops').map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center p-2 ${
                isActive ? "text-primary" : "text-gray-500"
              }`}
            >
              <item.icon className="h-6 w-6" />
              <span className="text-xs mt-1">{item.name}</span>
            </Link>
          )
        })}
      </div>

      {/* Enhanced Desktop Navigation */}
      <div className="hidden md:block fixed top-0 left-0 right-0 bg-sand-50/90 backdrop-blur border-b border-ink/10 z-[45]">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="h-16 flex items-center justify-between">
            {/* Left section with logo and main nav */}
            <div className="flex items-center gap-4 lg:gap-8">
              <TripnestLogo />
              <nav className="flex gap-1">
                {navigation.filter((item) => item.name !== 'Planner' && item.name !== 'Profile').map((item) => (
                  <Link 
                    key={item.name}
                    href={item.href} 
                    className={`${item.name === "Stops" ? "hidden lg:flex" : "flex"} items-center gap-2 px-3 lg:px-4 py-2 rounded-full transition-all duration-200
                      ${pathname === item.href 
                        ? "text-gray-900 font-medium relative after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-primary after:rounded-full" 
                        : "text-gray-600 hover:text-gray-900"}`}
                  >
                    <item.icon className={`h-4 w-4 transition-colors ${pathname === item.href ? 'text-primary' : ''}`} />
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Right section with actions */}
            <div className="flex items-center gap-3">
              {isAuthenticated && <NotificationButton />}

              {/* Saved Items */}
              <Link 
                href="/saved" 
                aria-label="Saved places"
                className={`relative p-2.5 rounded-full transition-all duration-200 
                  border group active:scale-[0.98]
                  ${pathname === "/saved" 
                    ? "text-primary border-primary bg-primary/[0.03]" 
                    : "text-gray-600 hover:text-gray-900 border-gray-200 hover:border-primary/30 hover:bg-gradient-to-r hover:from-primary/[0.03] hover:to-primary/[0.05]"}`}
              >
                <Heart className={`h-[18px] w-[18px] transition-colors
                  ${pathname === "/saved" ? "fill-primary/20" : "group-hover:text-primary"}`} />
                {savedItemsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-5 w-5 bg-primary 
                    rounded-full text-[11px] font-medium flex items-center justify-center text-white 
                    border-2 border-white shadow-sm scale-100 group-hover:scale-110 
                    transition-transform group-hover:ring-2 ring-primary/20">
                    {savedItemsCount}
                  </span>
                )}
              </Link>

              <div className="h-6 w-px bg-gray-200 mx-1" />

              {/* CTA Button */}
              <Button 
                onClick={() => router.push("/plan")}
                className="relative overflow-hidden bg-ink hover:bg-ink/90
                  text-white font-medium px-4 lg:px-6 py-2.5 rounded-full
                  active:scale-[0.98] transition-all duration-200 group
                  before:absolute before:inset-0 before:bg-[linear-gradient(90deg,rgba(255,255,255,0.1),rgba(255,255,255,0.2))] 
                  before:translate-x-[-100%] before:animate-[shimmer_2s_infinite] 
                  after:absolute after:inset-0 after:bg-gradient-to-r 
                  after:from-white/0 after:via-white/20 after:to-white/0
                  after:opacity-0 hover:after:opacity-100 after:transition-opacity
                  after:duration-500 border-0"
              >
                <div className="relative flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span className="relative z-10 text-sm hidden lg:inline">Plan with AI</span>
                  <svg 
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2.5" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14m-7-7 7 7-7 7"/>
                  </svg>
                </div>
              </Button>

              {/* Profile Menu */}
              <div className="relative">
                {isAuthenticated ? (
                  // Logged in user profile
                  <button 
                    onClick={toggleProfileMenu}
                    aria-label="Profile menu"
                    className={`flex items-center gap-2 p-1.5 rounded-full border transition-all duration-200 group
                      ${pathname === "/profile" 
                        ? "border-primary text-primary bg-primary/[0.03]" 
                        : "border-gray-200 text-gray-600 hover:text-gray-900 hover:border-primary/30 hover:bg-gradient-to-r hover:from-primary/[0.03] hover:to-primary/[0.05]"}`}
                  >
                    <img
                      src={avatarUrl(user?.avatar, user?.username)}
                      alt="Profile"
                      className="h-8 w-8 rounded-full ring-2 ring-transparent group-hover:ring-primary/20 transition-all object-cover"
                    />
                    <Menu className="h-4 w-4 group-hover:text-primary transition-colors" />
                  </button>
                ) : (
                  // Login/Register button for non-authenticated users
                  <Link
                    href="/auth/login"
                    className="flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-200
                      border border-gray-200 text-gray-600 hover:text-gray-900 hover:border-primary/30 
                      hover:bg-gradient-to-r hover:from-primary/[0.03] hover:to-primary/[0.05]"
                  >
                    <LogIn className="h-4 w-4" />
                    <span className="font-medium hidden lg:inline">Login</span>
                  </Link>
                )}

                {/* Profile dropdown menu */}
                {showProfileMenu && isAuthenticated && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-gray-100">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">{user?.username}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    </div>
                    <Link
                      href="/profile"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left flex items-center gap-2"
                      onClick={() => setShowProfileMenu(false)}
                    >
                      <User className="h-4 w-4" />
                      <span>Your Profile</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left flex items-center gap-2"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Spacer for desktop navigation */}
      <div className="hidden md:block h-16"></div>
    </>
  )
}

