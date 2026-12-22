import { Cell } from './Cell'

type Props = {
  wordLength: number
  isCompact?: boolean
}

export const EmptyRow = ({ wordLength, isCompact }: Props) => {
  const emptyCells = Array.from(Array(wordLength))

  return (
    <div className="flex justify-center mb-1" data-testid="row">
      {emptyCells.map((_, i) => (
        <Cell key={i} isCompact={isCompact} />
      ))}
    </div>
  )
}
