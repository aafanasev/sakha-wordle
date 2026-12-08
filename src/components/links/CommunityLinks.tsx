import { UserGroupIcon, MailIcon } from '@heroicons/react/outline'
import { X_URL } from '../../constants/settings'

// How other players did (the hashtag on X) and the feedback form.
export const CommunityLinks = () => (
  <div className="text-left mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-300">
    <p>
      <UserGroupIcon className="inline-flex h-4 w-4" /> Атын дьон X-ка
      кыайыылара{' '}
      <a
        href={X_URL}
        target="_blank"
        rel="noreferrer"
        className="text-blue-500 dark:text-blue-300"
      >
        #буордулу
      </a>
    </p>
    <p className="mt-2">
      <MailIcon className="inline-flex h-4 w-4" /> Оонньуу оҥорооччулардыын{' '}
      <a
        href="https://forms.gle/bhv7rpYjsgTdcR7s5"
        target="_blank"
        rel="noreferrer"
        className="text-blue-500 dark:text-blue-300"
      >
        санааҕытын үллэстиҥ
      </a>
    </p>
  </div>
)
