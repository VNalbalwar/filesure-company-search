'use client'

import { CheckIcon, CopyIcon } from 'lucide-react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { age, date, numberPieces, rupees } from '@/lib/format'
import { highlight, type Match } from '@/lib/search'

export const COLUMNS = 'md:grid md:grid-cols-[minmax(0,1fr)_8.5rem_7rem_9rem] md:gap-x-4'

const STATUS_COLOURS: Record<string, string> = {
  Active: 'bg-[#e5f4ea] text-[#17663a]',
  'Under Liquidation': 'bg-[#fdecea] text-[#ae1c14]',
  Amalgamated: 'bg-[#fcf0d6] text-[#7a4a00]',
  'Strike Off': 'bg-[#e9e7ef] text-[#47445a]',
}

function Name({ text, words }: { text: string; words: string[] }) {
  return highlight(text, words).map((part, i) =>
    part.marked ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>,
  )
}

// Phone: one stack, in this order. Desktop: the COLUMNS grid.
export default function CompanyRow({ match }: { match: Match }) {
  const { company, field, words, numberPart } = match
  const former = field === 'oldName'

  return (
    <div className={`flex flex-col items-start gap-1 p-4 ${COLUMNS}`}>
      <div className="min-w-0 break-words md:col-start-1 md:row-start-1">
        <h2 className="text-lg leading-snug font-bold">
          <Name text={company.name} words={field === 'name' ? words : []} />
        </h2>
        {company.oldName && (
          <p className="mt-1 text-sm text-muted-foreground">
            {former && <span className="block font-bold text-primary">Matched former name</span>}
            Formerly <Name text={company.oldName} words={former ? words : []} />
          </p>
        )}
      </div>

      <span
        className={`rounded-full px-2.5 py-1 text-[13px] font-bold whitespace-nowrap md:col-start-4 md:row-start-1 md:justify-self-start ${STATUS_COLOURS[company.status] ?? 'bg-muted'}`}
      >
        {company.status}
      </span>

      <p className="text-sm tabular-nums md:col-start-2 md:row-span-2 md:row-start-1">
        <span className="sr-only">Registered in </span>
        {company.state}
        <span className="block text-muted-foreground">
          {date(company.incorporated)} <span className="md:block">({age(company.incorporated)})</span>
        </span>
      </p>

      <div className="flex items-center gap-1 md:col-start-1 md:row-start-2 md:self-end">
        <span className="font-mono text-sm break-all">
          {numberPieces(company.number, numberPart).map((piece) => {
            const style = piece.strong ? 'font-bold text-foreground' : 'text-muted-foreground'
            const Tag = piece.marked ? 'mark' : 'span'
            return (
              <Tag key={piece.text} className={style}>
                {piece.text}
              </Tag>
            )
          })}
        </span>
        <CopyButton number={company.number} />
      </div>

      <p className="text-sm tabular-nums md:col-start-3 md:row-start-1">
        <span className="md:sr-only">Paid-up </span>
        {rupees(company.capital)}
      </p>
    </div>
  )
}

function CopyButton({ number }: { number: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number)
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), state === 'failed' ? 3000 : 1500)
  }

  return (
    <>
      <Button
        variant="ghost"
        className="h-11 min-w-11 text-muted-foreground"
        aria-label={`Copy company number ${number}`}
        onClick={copy}
      >
        {state === 'copied' ? (
          <m.span className="flex items-center gap-1 text-primary" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
            <CheckIcon aria-hidden /> Copied
          </m.span>
        ) : (
          <CopyIcon aria-hidden />
        )}
      </Button>
      <span role="status" className="text-sm">
        {state === 'copied' && <span className="sr-only">Company number copied</span>}
        {state === 'failed' && 'Select the number to copy it'}
      </span>
    </>
  )
}
