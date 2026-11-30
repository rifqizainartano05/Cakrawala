import React from 'react';
import {
  CircleUser,
  Files,
  Keyboard,
  LayoutTemplate,
  ListTree,
  Search,
  Settings,
} from 'lucide-react';

export type ActivityView = 'explorer' | 'search' | 'outline' | 'snippets';

interface ActivityBarProps {
  activeView: ActivityView;
  sidebarOpen: boolean;
  profileActive?: boolean;
  settingsActive?: boolean;
  onSelectLeftView: (view: ActivityView) => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
}

export const ActivityBar: React.FC<ActivityBarProps> = ({
  activeView,
  sidebarOpen,
  profileActive = false,
  settingsActive = false,
  onSelectLeftView,
  onOpenProfile,
  onOpenSettings,
  onOpenShortcuts,
}) => {
  const leftItems: {
    id: ActivityView;
    label: string;
    shortcut: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'explorer',
      label: 'Workspace Documents',
      shortcut: 'Ctrl+Shift+E',
      icon: <Files className="h-[18px] w-[18px]" strokeWidth={1.7} />,
    },
    {
      id: 'search',
      label: 'Search Across Workspace',
      shortcut: 'Ctrl+Shift+F',
      icon: <Search className="h-[18px] w-[18px]" strokeWidth={1.7} />,
    },
    {
      id: 'outline',
      label: 'Document Outline',
      shortcut: 'Ctrl+Shift+O',
      icon: <ListTree className="h-[18px] w-[18px]" strokeWidth={1.7} />,
    },
    {
      id: 'snippets',
      label: 'Templates',
      shortcut: 'Templates',
      icon: <LayoutTemplate className="h-[18px] w-[18px]" strokeWidth={1.7} />,
    },
  ];

  const itemCls = (isActive: boolean) =>
    `group relative flex h-11 w-full items-center justify-center transition-colors ${
      isActive
        ? 'text-[var(--ide-text)]'
        : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
    }`;

  return (
    <aside
      aria-label="Activity Bar"
      className="no-print flex w-[46px] shrink-0 select-none flex-col items-center justify-between border-r border-[var(--ide-border)] bg-[var(--ide-bg-shell)] py-1"
    >
      <div className="flex w-full flex-col items-center">
        {leftItems.map((item) => {
          const isActive = sidebarOpen && activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectLeftView(item.id)}
              title={`${item.label} (${item.shortcut})`}
              aria-label={item.label}
              className={itemCls(isActive)}
            >
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-[2px] rounded-r bg-[var(--ide-accent)]" />
              )}
              {item.icon}
            </button>
          );
        })}
      </div>

      <div className="flex w-full flex-col items-center">
        <button
          type="button"
          onClick={onOpenProfile}
          title="User Profile & Identity"
          aria-label="Profile"
          className={itemCls(profileActive)}
        >
          <CircleUser className="h-[18px] w-[18px]" strokeWidth={1.7} />
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          title="Workbench Settings (Ctrl+,)"
          aria-label="Settings"
          className={itemCls(settingsActive)}
        >
          <Settings className="h-[18px] w-[18px]" strokeWidth={1.7} />
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts (Ctrl+/)"
          aria-label="Keyboard Shortcuts"
          className={itemCls(false)}
        >
          <Keyboard className="h-[18px] w-[18px]" strokeWidth={1.7} />
        </button>
      </div>
    </aside>
  );
};
