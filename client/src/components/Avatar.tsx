import type { Profile } from '../lib/types'
import { initialsOf } from '../lib/utils'

export function Avatar({ profile, large }: { profile: Profile; large?: boolean }) {
  return (
    <span className={large ? 'avatar large' : 'avatar'}>
      {profile.photo ? <img src={profile.photo} alt="" /> : initialsOf(profile.name)}
    </span>
  )
}
