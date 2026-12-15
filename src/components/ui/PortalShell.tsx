import React, { useState } from 'react';
import {
  Globe,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
} from 'lucide-react';
import { LOCALE_OPTIONS } from '../../i18n/translations.ts';
import type { LocaleCode } from '../../types/hotel.ts';
import { Button } from './Button.tsx';
import { Dropdown } from './Dropdown.tsx';

export interface PortalNavItem<T extends string = string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface PortalShellProps<T extends string = string> {
  portalTitle: string;
  navItems: Array<PortalNavItem<T>>;
  activeTab: T;
  onSelectTab: (tab: T) => void;
  sidebarFooter?: React.ReactNode;
  headerActions?: React.ReactNode;
  locale: LocaleCode;
  onChangeLocale: (locale: LocaleCode) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  signedIn: boolean;
  onSignOut: () => void;
  signOutLabel: string;
  publicLabel: string;
  onGoPublic: () => void;
  children: React.ReactNode;
}

export function PortalShell<T extends string = string>({
  portalTitle,
  navItems,
  activeTab,
  onSelectTab,
  sidebarFooter,
  headerActions,
  locale,
  onChangeLocale,
  theme,
  onToggleTheme,
  signedIn,
  onSignOut,
  signOutLabel,
  publicLabel,
  onGoPublic,
  children,
}: PortalShellProps<T>) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label ?? '';

  return (
    <div className="min-h-screen flex bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-stone-100">
      <aside
        className={`no-print hidden md:flex flex-col border-e border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
          {!collapsed && (
            <span className="font-display text-lg font-semibold truncate">{portalTitle}</span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-700 text-white'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-stone-200 dark:border-zinc-800 space-y-2">
          <Button variant="outline" size="sm" className="w-full" onClick={onGoPublic}>
            {collapsed ? 'Web' : publicLabel}
          </Button>
          {!collapsed && sidebarFooter}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-16 px-4 sm:px-6 border-b border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNav((v) => !v)}
              className="md:hidden p-2 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              aria-label="Toggle navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold truncate">
              {portalTitle} / {activeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <div className="hidden sm:block">
              <Dropdown<LocaleCode>
                size="sm"
                align="end"
                icon={<Globe className="w-3.5 h-3.5" />}
                value={locale}
                onChange={onChangeLocale}
                options={LOCALE_OPTIONS.map((o) => ({ value: o.code, label: o.native }))}
                ariaLabel="Language"
              />
            </div>
            <Button variant="outline" size="sm" onClick={onToggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </Button>
            {signedIn && (
              <Button variant="outline" size="sm" onClick={onSignOut} title={signOutLabel}>
                <LogOut className="w-4 h-4" />
              </Button>
            )}
          </div>
        </header>

        {mobileNav && (
          <div className="no-print md:hidden border-b border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 flex flex-wrap gap-2">
            {navItems.map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={activeTab === item.id ? 'primary' : 'outline'}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileNav(false);
                }}
              >
                {item.label}
              </Button>
            ))}
            <Button size="sm" variant="outline" onClick={onGoPublic}>
              {publicLabel}
            </Button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
