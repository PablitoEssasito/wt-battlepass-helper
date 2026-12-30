import type { Forecast } from "../helpers/forecast";
import { goldenEagles, oneDecimal } from "../helpers/format";
import type { Offer, OfferId } from "../helpers/offers";

interface Props {
  contributions: Forecast["contributions"];
  seasonOver: boolean;
  pace: string;
  offers: Offer[];
  /** Offers that close a gap can be picked, which rebuilds the bridge. */
  selectable: boolean;
  picked: OfferId | null;
  onToggleOffer: (offer: Offer) => void;
}

function ForecastPanel({ contributions, seasonOver, pace, offers, selectable, picked, onToggleOffer }: Props) {
  const sources = [
    { label: "Logins", levels: contributions.logins, className: "logins" },
    { label: "Easy tasks", levels: contributions.easy, className: "easy" },
    { label: "Medium tasks", levels: contributions.medium, className: "medium" },
    { label: "Special tasks", levels: contributions.special, className: "special" },
  ].filter((source) => source.levels > 0);
  const total = sources.reduce((sum, source) => sum + source.levels, 0);

  return (
    <section aria-labelledby="earn-heading">
      <h2 id="earn-heading">
        {seasonOver ? "The season is over" : `${oneDecimal(total)} levels still to earn`}
      </h2>
      {total > 0 && (
        <>
          <div className="stack" aria-hidden="true">
            {sources.map((source) => (
              <i key={source.label} className={source.className} style={{ flexGrow: source.levels }} />
            ))}
          </div>
          <ul className="legend">
            {sources.map((source) => (
              <li key={source.label}>
                <i className={source.className} />
                {source.label} <b>+{oneDecimal(source.levels)}</b>
              </li>
            ))}
          </ul>
        </>
      )}
      {pace && <p className="pace">{pace}</p>}
      <div className="offers">
        {offers.map((offer) => {
          const content = (
            <>
              <span>{offer.title}</span>
              <b>{goldenEagles(offer.cost)}</b>
            </>
          );
          return selectable ? (
            <button
              key={offer.id}
              type="button"
              className="offer"
              aria-pressed={picked === offer.id}
              onClick={() => onToggleOffer(offer)}
            >
              {content}
            </button>
          ) : (
            <div key={offer.id} className="offer">
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default ForecastPanel;
