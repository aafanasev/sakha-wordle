import classnames from 'classnames'

type Props = {
  index: number
  size: number
  label: string
  isCurrentDayRow?: boolean
}

export const Progress = ({ index, size, label, isCurrentDayRow }: Props) => {
  return (
    <div className="flex justify-left m-1">
      <div className="items-center justify-center w-2">{index + 1}</div>
      <div className="rounded-full w-full ml-2">
        <div
          style={{ width: `${5 + size}%` }}
          className={classnames(
            'min-w-[1.5rem] text-xs font-medium text-white text-right px-1.5 py-0.5 rounded-r',
            isCurrentDayRow ? 'bg-green-500' : 'bg-slate-400 dark:bg-slate-600'
          )}
        >
          {label}
        </div>
      </div>
    </div>
  )
}
