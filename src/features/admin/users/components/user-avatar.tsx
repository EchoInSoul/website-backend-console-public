import { UserRound } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar'
import { resolveStorageUrl } from '#/integrations/api/storage-url'

type UserAvatarProps = {
  readonly avatar: { readonly url: string } | null
  readonly alt?: string
  readonly className?: string
  readonly iconClassName?: string
}

export function UserAvatar({
  avatar,
  alt = '',
  className = 'size-8',
  iconClassName = 'size-4',
}: UserAvatarProps) {
  const rawAvatarUrl = avatar?.url.trim() || null
  const avatarUrl = rawAvatarUrl ? resolveStorageUrl(rawAvatarUrl) : null

  return (
    <Avatar className={className}>
      {avatarUrl ? <AvatarImage src={avatarUrl} alt={alt} /> : null}
      <AvatarFallback>
        <UserRound aria-hidden="true" className={iconClassName} />
      </AvatarFallback>
    </Avatar>
  )
}
