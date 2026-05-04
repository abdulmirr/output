import { getProfile } from '@/lib/api/queries';
import { NavUser, NavUserHydrator } from './nav-user';

export async function NavUserServer() {
  const profile = await getProfile();
  const snapshot = profile
    ? {
        displayName: profile.displayName,
        preferredName: profile.preferredName,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
      }
    : null;

  return (
    <>
      <NavUserHydrator profile={snapshot} />
      <NavUser initial={snapshot} />
    </>
  );
}
