import { Select } from 'antd';
import { APPS, currentApp, switchApp } from '@utils/currentApp';

export const AppSwitcher: React.FC = () => (
  <Select
    aria-label="App"
    value={currentApp()}
    onChange={switchApp}
    options={APPS.map((a) => ({ value: a.key, label: a.name }))}
    style={{ width: 220 }}
  />
);
