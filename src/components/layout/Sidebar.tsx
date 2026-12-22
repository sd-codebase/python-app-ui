import { Layout, Menu } from 'antd';
import {
  DashboardOutlined,
  SettingOutlined,
  TeamOutlined,
  FileTextOutlined,
  FormOutlined,
  HistoryOutlined,
  CustomerServiceOutlined,
  NotificationOutlined,
  ShareAltOutlined,
  ControlOutlined,
  CloudDownloadOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUIStore } from '@stores/uiStore';
import { ROUTES } from '@utils/constants';
import type { MenuProps } from 'antd';

const { Sider } = Layout;

export const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { sidebarCollapsed, setSidebarCollapsed } = useUIStore();

  const menuItems: MenuProps['items'] = [
    {
      key: ROUTES.ADMIN_DASHBOARD,
      icon: <DashboardOutlined />,
      label: 'Dashboard',
    },
    {
      key: ROUTES.SET_TEST,
      icon: <FormOutlined />,
      label: 'Set Test Formats',
    },
    {
      key: ROUTES.ADMIN_PREDEFINED_TESTS,
      icon: <FileTextOutlined />,
      label: 'Predefined Tests',
    },
    {
      key: ROUTES.ADMIN_USERS,
      icon: <TeamOutlined />,
      label: 'Users',
    },
    {
      key: ROUTES.ADMIN_ACTIVITY_LOGS,
      icon: <HistoryOutlined />,
      label: 'Activity Logs',
    },
    {
      key: ROUTES.ADMIN_SUPPORT,
      icon: <CustomerServiceOutlined />,
      label: 'Support',
    },
    {
      key: ROUTES.ADMIN_APP_UPDATES,
      icon: <CloudDownloadOutlined />,
      label: 'App updates',
    },
    {
      key: ROUTES.ADMIN_APP_SETTINGS,
      icon: <ControlOutlined />,
      label: 'App settings',
    },
    {
      key: ROUTES.ADMIN_OFFER_BANNER,
      icon: <NotificationOutlined />,
      label: 'Offer banner',
    },
    // the posting tool runs only on this computer (npm run social); a built dashboard has no entry
    ...(import.meta.env.DEV ? [{ key: ROUTES.ADMIN_SOCIAL_POSTS, icon: <ShareAltOutlined />, label: 'Social posts' }] : []),
    {
      key: ROUTES.ADMIN_SETTINGS,
      icon: <SettingOutlined />,
      label: 'Settings',
    },
  ];

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };

  return (
    <Sider
      collapsible
      collapsed={sidebarCollapsed}
      onCollapse={setSidebarCollapsed}
      style={{
        overflow: 'auto',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0,
      }}
    >
      <div
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: sidebarCollapsed ? 16 : 20,
          fontWeight: 600,
        }}
      >
        {sidebarCollapsed ? 'A' : 'App'}
      </div>
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={handleMenuClick}
      />
    </Sider>
  );
};
