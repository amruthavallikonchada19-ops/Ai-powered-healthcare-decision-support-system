import React from 'react';
import { Shield, LogOut, User as UserIcon, HeartPulse, Activity } from 'lucide-react';
import { User } from '../types';

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
  onNavigate: (view: string) => void;
  currentView: string;
}

export default function Navbar({ user, onLogout, onNavigate, currentView }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200/80 backdrop-blur-md support-backdrop:bg-white/60 no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo / Title */}
        <div 
          onClick={() => onNavigate(user ? 'dashboard' : 'landing')}
          className="flex items-center gap-2.5 cursor-pointer group"
          id="nav-logo-btn"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
            <HeartPulse className="h-6 w-6" />
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900 block leading-tight">
              Aegis Clinical
            </span>
            <span className="text-[10px] font-mono tracking-wider uppercase text-sky-600 font-semibold block leading-none">
              Decision Support System
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1.5">
          <button
            onClick={() => onNavigate('landing')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              currentView === 'landing' 
                ? 'bg-slate-100 text-slate-900' 
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
            }`}
            id="nav-home-btn"
          >
            Home
          </button>
          <button
            onClick={() => onNavigate('about')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              currentView === 'about' 
                ? 'bg-slate-100 text-slate-900' 
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
            }`}
            id="nav-about-btn"
          >
            About System
          </button>
          <button
            onClick={() => onNavigate('contact')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              currentView === 'contact' 
                ? 'bg-slate-100 text-slate-900' 
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
            }`}
            id="nav-contact-btn"
          >
            Support & Directory
          </button>
        </nav>

        {/* User Actions */}
        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-4">
              {/* User badge */}
              <div 
                onClick={() => onNavigate('profile')}
                className="flex items-center gap-2.5 cursor-pointer hover:opacity-85 transition-opacity"
                id="nav-profile-badge"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <UserIcon className="h-4 w-4" />
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-slate-900 max-w-[120px] truncate leading-tight">
                    {user.name}
                  </p>
                  <span className="inline-flex items-center rounded bg-sky-50 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700 uppercase tracking-wider font-mono">
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Logout Button */}
              <button
                onClick={onLogout}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors gap-1.5 cursor-pointer"
                id="nav-logout-btn"
                title="Logout"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('login')}
                className="px-3.5 py-1.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                id="nav-login-btn"
              >
                Sign In
              </button>
              <button
                onClick={() => onNavigate('register')}
                className="px-3.5 py-1.5 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 hover:shadow-sm transition-all"
                id="nav-register-btn"
              >
                Register
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
