import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { ProfileClient } from '@/components/profile-client';

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }

  return (
    <ProfileClient
      initialUser={{
        id: user.id,
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        avatarUrl: user.avatarUrl,
        isDemo: user.isDemo,
      }}
    />
  );
}
