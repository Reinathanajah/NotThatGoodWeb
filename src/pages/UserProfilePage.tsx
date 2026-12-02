import { AppShell } from '../components/layout/AppShell.tsx'
import { ProfileEditForm } from '../components/profile/ProfileEditForm.tsx'
import { StatusBanner } from '../components/ui/StatusBanner.tsx'
import { useAuth } from '../context/authContextValue.ts'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'

export function UserProfilePage() {
  useDocumentTitle('Profile')
  const { user, refreshProfile } = useAuth()

  return (
    <AppShell>
      <header className="gram-page-banner">
        <img
          src="/assets/photos/tile-profile.jpg"
          alt="Study desk with notebook, laptop, and coffee cup"
          width={1280}
          height={853}
          fetchPriority="high"
        />
        <div className="gram-photo-scrim">
          <h1 className="sf-heading-display">{user?.fullName ?? 'Profile'}</h1>
          <p>Account details and localization preferences.</p>
        </div>
      </header>

      {!user ? (
        <StatusBanner variant="loading" title="Loading profile" />
      ) : (
        <div className="profile-wrap">
          <ProfileEditForm user={user} onUpdated={refreshProfile} />
        </div>
      )}
    </AppShell>
  )
}
