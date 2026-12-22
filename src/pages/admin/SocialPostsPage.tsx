import { AppLayout } from '@components/layout';

/** The social post tool runs as its own page, so the dashboard's styles do not touch the post images. */
export const AdminSocialPostsPage: React.FC = () => (
  <AppLayout>
    <iframe title="Social posts" src="/social.html" style={{ width: '100%', height: 'calc(100vh - 130px)', border: 0, borderRadius: 8 }} />
  </AppLayout>
);
