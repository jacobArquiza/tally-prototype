import { useTally } from '../state/TallyContext'
import { Button } from '../components/Button'
import { TopBar } from '../components/TopBar'

export function QuarterPassScreen() {
  const tally = useTally()
  return (
    <div className="screen">
      <TopBar title="Quarter Pass" onBack={tally.back} />
      <div className="screen-scroll">
        <p className="eyebrow">For a term abroad</p>
        <h2 className="quiet-title">One pass for the quarter, not another monthly bill.</h2>
        <div className="pass-hero">
          <span className="amount amount-xl">$9.99</span>
          <span className="muted">once per quarter</span>
        </div>
        <p className="quiet-copy">
          Keep Tally with you from the first week to the flight home. It follows the study-abroad calendar, then it ends.
        </p>
        <ul className="pass-points">
          <li>Priced for a quarter abroad, not a subscription you forget.</li>
          <li>The dinner, the receipt, and the guest link in this prototype stay open either way.</li>
          <li>Nothing here charges a card.</li>
        </ul>
      </div>
      <div className="screen-footer">
        <Button full onClick={tally.back}>
          Continue without paying
        </Button>
      </div>
    </div>
  )
}
