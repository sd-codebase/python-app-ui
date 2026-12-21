import { Alert, Typography } from 'antd';

export const PAGE = 20;
export const when = (t?: string | null) => (t ? new Date(t).toLocaleString('en-IN') : '-');
export const Title = ({ children }: { children: React.ReactNode }) => <Typography.Title level={2}>{children}</Typography.Title>;
export const Failed = ({ error }: { error: Error | null }) => (error ? <Alert type="error" message={error.message} style={{ marginBottom: 16 }} /> : null);

/** One table column per key; objects are shown as short JSON. */
export const columns = (keys: (string | [string, string])[]) =>
  keys.map((k) => {
    const [key, title] = Array.isArray(k) ? k : [k, k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())];
    return {
      title, dataIndex: key,
      render: (v: unknown) => {
        if (v === null || v === undefined || v === '') return '-';
        if (typeof v === 'boolean') return v ? 'Yes' : 'No';
        if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) return when(v);
        const text = typeof v === 'object' ? JSON.stringify(v) : String(v);
        return text.length > 80 ? `${text.slice(0, 80)}…` : text;
      },
    };
  });
