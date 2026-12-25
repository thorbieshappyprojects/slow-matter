import { splitShipNames } from './shipNameText';

/** A sentence with the ship names in it set in italics (shipNameText.ts). */
export function ShipNames({ text }: { text: string }) {
  return (
    <>
      {splitShipNames(text).map((part, i) =>
        i % 2 === 1 ? (
          <em key={i} className="ship-name">
            {part}
          </em>
        ) : (
          part
        ),
      )}
    </>
  );
}
